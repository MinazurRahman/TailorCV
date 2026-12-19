// SECURITY.md section 6: only PDF and DOCX, checked by extension AND magic bytes (never the MIME type
// alone), size and page limits, and a zip-bomb guard that reads DOCX entry sizes before anything is
// decompressed. Pure functions, shared by the browser worker and the tests.

export const MAX_FILE_BYTES = 5 * 1024 * 1024
export const MAX_PDF_PAGES = 10
/** Total uncompressed size allowed for a DOCX, and the most any one entry may expand. */
export const MAX_DOCX_UNCOMPRESSED_BYTES = 30 * 1024 * 1024
export const MAX_COMPRESSION_RATIO = 100
/** Below this many visible characters, a PDF is treated as scanned (an image of text). */
export const MIN_TEXT_CHARS = 100

export type FileKind = "pdf" | "docx"

export type ParseErrorCode =
  | "unsupported_type"
  | "too_large"
  | "empty"
  | "too_many_pages"
  | "unreadable"
  | "no_text"
  | "too_complex"
  | "timeout"
  | "too_long"

/** design.md 8: what happened and what to do. `no_text` is design.md's exact wording. */
export const PARSE_ERRORS: Record<ParseErrorCode, string> = {
  unsupported_type: "This file type isn't supported. Upload a PDF or DOCX file.",
  too_large: "The file is larger than 5 MB. Upload a smaller PDF or DOCX, for example a version without images.",
  empty: "The file is empty. Choose another file.",
  too_many_pages: "The PDF has more than 10 pages. Upload just your CV, up to 10 pages.",
  unreadable: "The file couldn't be read. It may be damaged. Save it again as PDF or DOCX, or enter your details manually.",
  no_text: "The file couldn't be read. Upload a PDF or DOCX that contains selectable text, or enter your details manually.",
  too_complex: "The file is too complex to read safely. Save it again as a simple PDF or DOCX, or enter your details manually.",
  timeout: "Reading the file took too long. Try a simpler PDF or DOCX, or enter your details manually.",
  too_long: "The text in this file is longer than 30,000 characters. Upload just your CV, or enter your details manually.",
}

export class ParseError extends Error {
  constructor(readonly code: ParseErrorCode) {
    super(code)
  }
}

const startsWith = (bytes: Uint8Array, signature: number[]) => signature.every((b, i) => bytes[i] === b)
const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d] // %PDF-
const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04] // PK\x03\x04

/** Accepts a file only when its extension and its first bytes agree. */
export function checkFile(name: string, size: number, head: Uint8Array): FileKind {
  if (size === 0) throw new ParseError("empty")
  if (size > MAX_FILE_BYTES) throw new ParseError("too_large")
  const ext = name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1]
  if (ext === "pdf" && startsWith(head, PDF_MAGIC)) return "pdf"
  if (ext === "docx" && startsWith(head, ZIP_MAGIC)) return "docx"
  throw new ParseError("unsupported_type")
}

export type ZipEntry = { name: string; compressedSize: number; uncompressedSize: number }

/** Reads the ZIP central directory (no decompression). Throws `unreadable` on a malformed archive. */
export function zipEntries(bytes: Uint8Array): ZipEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  // The end-of-central-directory record is in the last 22 + 65,535 bytes (it may carry a comment).
  let eocd = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 0xffff); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new ParseError("unreadable")
  const count = view.getUint16(eocd + 10, true)
  let offset = view.getUint32(eocd + 16, true)
  const entries: ZipEntry[] = []
  const decoder = new TextDecoder()
  for (let n = 0; n < count; n++) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) throw new ParseError("unreadable")
    const compressedSize = view.getUint32(offset + 20, true)
    const uncompressedSize = view.getUint32(offset + 24, true)
    const nameLength = view.getUint16(offset + 28, true)
    const extraLength = view.getUint16(offset + 30, true)
    const commentLength = view.getUint16(offset + 32, true)
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength))
    entries.push({ name, compressedSize, uncompressedSize })
    offset += 46 + nameLength + extraLength + commentLength
  }
  return entries
}

/** Zip-bomb guard: total and per-entry expansion limits, and the entry a real DOCX must have. */
export function checkDocxArchive(bytes: Uint8Array) {
  const entries = zipEntries(bytes)
  if (!entries.some((e) => e.name === "word/document.xml")) throw new ParseError("unreadable")
  const total = entries.reduce((sum, e) => sum + e.uncompressedSize, 0)
  // ZIP64 archives report 0xFFFFFFFF here; a CV never needs one.
  const suspicious = entries.some(
    (e) => e.uncompressedSize === 0xffffffff || e.uncompressedSize > Math.max(1, e.compressedSize) * MAX_COMPRESSION_RATIO + 64 * 1024
  )
  if (total > MAX_DOCX_UNCOMPRESSED_BYTES || suspicious) throw new ParseError("too_complex")
}

/** A PDF made of images of text has almost no extractable characters. */
export function hasEnoughText(text: string) {
  return text.replace(/\s/g, "").length >= MIN_TEXT_CHARS
}
