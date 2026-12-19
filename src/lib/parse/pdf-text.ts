import { MAX_PDF_PAGES, ParseError } from "./file-check"

// Text from a PDF in reading order. pdf.js returns text runs with positions; two-column CVs
// would come out interleaved line by line, so runs are grouped into lines, lines into segments,
// and a second column is detected and read after the first.

export type TextRun = { str: string; x: number; y: number; width: number; height: number }

type Segment = { x: number; end: number; text: string }
type Line = { y: number; segments: Segment[] }

/** Runs further apart than this on one line are separate segments (likely separate columns). */
const SEGMENT_GAP = 18
const ALIGN_TOLERANCE = 4

function toLines(runs: TextRun[]): Line[] {
  const sorted = runs.filter((r) => r.str.trim()).sort((a, b) => b.y - a.y || a.x - b.x)
  const lines: { y: number; runs: TextRun[] }[] = []
  for (const run of sorted) {
    const line = lines.at(-1)
    if (line && Math.abs(line.y - run.y) <= Math.max(2, run.height * 0.5)) line.runs.push(run)
    else lines.push({ y: run.y, runs: [run] })
  }
  return lines.map((line) => {
    const segments: Segment[] = []
    for (const run of line.runs.sort((a, b) => a.x - b.x)) {
      const last = segments.at(-1)
      if (last && run.x - last.end <= SEGMENT_GAP) {
        last.text += (run.x - last.end > 1 && !last.text.endsWith(" ") && !run.str.startsWith(" ") ? " " : "") + run.str
        last.end = run.x + run.width
      } else segments.push({ x: run.x, end: run.x + run.width, text: run.str })
    }
    return { y: line.y, segments }
  })
}

/**
 * Finds the left edge of a second column: many segments start at the same x in the right part of
 * the page, and some lines start there with nothing to their left. Right-aligned dates on a
 * single-column CV don't qualify: their start positions vary with their width.
 */
function findColumnSplit(lines: Line[], pageWidth: number): number | null {
  const starts = lines.flatMap((l) => l.segments.map((s) => s.x)).filter((x) => x > pageWidth * 0.25 && x < pageWidth * 0.75)
  for (const candidate of [...new Set(starts.map(Math.round))].sort((a, b) => a - b)) {
    const aligned = lines.filter((l) => l.segments.some((s) => Math.abs(s.x - candidate) <= ALIGN_TOLERANCE)).length
    const rightOnly = lines.filter((l) => Math.abs(l.segments[0].x - candidate) <= ALIGN_TOLERANCE).length
    const crossing = lines.filter((l) => l.segments.some((s) => s.x < candidate - ALIGN_TOLERANCE && s.end > candidate + ALIGN_TOLERANCE)).length
    if (aligned >= 4 && rightOnly >= 2 && crossing <= Math.max(1, lines.length * 0.05)) return candidate - ALIGN_TOLERANCE
  }
  return null
}

export function orderPageText(runs: TextRun[], pageWidth: number): string {
  const lines = toLines(runs)
  const split = findColumnSplit(lines, pageWidth)
  const join = (segments: Segment[]) => segments.map((s) => s.text.trim()).join("  ")
  if (split === null) return lines.map((l) => join(l.segments)).join("\n")
  const left = lines.map((l) => join(l.segments.filter((s) => s.x < split))).filter(Boolean)
  const right = lines.map((l) => join(l.segments.filter((s) => s.x >= split))).filter(Boolean)
  return [...left, "", ...right].join("\n")
}

/** The subset of pdf.js this module uses, so the browser build and the Node test build both fit. */
type PdfJs = {
  getDocument: (src: Record<string, unknown>) => {
    promise: Promise<{
      numPages: number
      getPage: (n: number) => Promise<{
        view: number[]
        getTextContent: () => Promise<{ items: unknown[] }>
      }>
    }>
    destroy: () => Promise<void>
  }
}

export async function pdfToText(pdfjs: PdfJs, data: Uint8Array): Promise<string> {
  let task: ReturnType<PdfJs["getDocument"]>
  let doc
  try {
    task = pdfjs.getDocument({
      data,
      // Nothing is fetched and nothing interactive runs: no fonts, CMaps, XFA forms or streaming.
      disableFontFace: true,
      useSystemFonts: false,
      enableXfa: false,
      disableStream: true,
      disableAutoFetch: true,
      isOffscreenCanvasSupported: false,
      useWasm: false,
      stopAtErrors: true,
      verbosity: 0,
    })
    doc = await task.promise
  } catch {
    throw new ParseError("unreadable")
  }
  try {
    if (doc.numPages > MAX_PDF_PAGES) throw new ParseError("too_many_pages")
    const pages: string[] = []
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      const content = await page.getTextContent()
      const runs = content.items.flatMap((item) => {
        const i = item as { str?: string; transform?: number[]; width?: number; height?: number }
        return typeof i.str === "string" && i.transform
          ? [{ str: i.str, x: i.transform[4], y: i.transform[5], width: i.width ?? 0, height: i.height ?? Math.abs(i.transform[3]) }]
          : []
      })
      pages.push(orderPageText(runs, page.view[2] - page.view[0]))
    }
    return pages.join("\n\n")
  } catch (error) {
    throw error instanceof ParseError ? error : new ParseError("unreadable")
  } finally {
    await task.destroy().catch(() => {})
  }
}
