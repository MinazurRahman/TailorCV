import { checkDocxArchive, ParseError } from "./file-check"

// mammoth's browser build reads `arrayBuffer` and its Node build reads `buffer`; both accept an ArrayBuffer.
type Mammoth = { extractRawText: (input: { arrayBuffer: ArrayBuffer; buffer: ArrayBuffer }) => Promise<{ value: string }> }

/** Text from a DOCX. The archive's entry sizes are checked before mammoth decompresses anything. */
export async function docxToText(mammoth: Mammoth, data: Uint8Array): Promise<string> {
  checkDocxArchive(data)
  try {
    const arrayBuffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer
    const { value } = await mammoth.extractRawText({ arrayBuffer, buffer: arrayBuffer })
    // mammoth separates paragraphs with blank lines; one line break per paragraph reads like the PDF output.
    return value.replace(/\n{2,}/g, "\n").trim()
  } catch {
    throw new ParseError("unreadable")
  }
}
