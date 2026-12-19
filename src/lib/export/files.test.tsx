import { join } from "node:path"
import { renderToBuffer } from "@react-pdf/renderer"
import { Packer } from "docx"
import mammoth from "mammoth"
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs"
import { describe, expect, it } from "vitest"
import { fullCv } from "@/test/fixtures"
import { buildDocument } from "./document"
import { buildDocxDocument } from "./docx"
import { CvPdf, registerPdfFonts } from "./pdf"
import { TEMPLATES } from "./templates"
import { buildTxt } from "./txt"

// Reads the generated files back the way an applicant tracking system would: as extracted text.
const cv = fullCv()
cv.basics.name = "Łukasz Nguyễn"
const blocks = buildDocument(cv)
const expectedLines = buildTxt(blocks)
  .split("\n")
  .filter(Boolean)
  .map((l) => l.replace(/^- /, ""))

function expectInOrder(text: string, lines: string[]) {
  let from = 0
  for (const line of lines) {
    const at = text.indexOf(line, from)
    expect(at, `"${line}" missing or out of order`).toBeGreaterThanOrEqual(0)
    from = at + line.length
  }
}

describe.each(Object.values(TEMPLATES))("$name template", (template) => {
  it("DOCX contains every line as real paragraphs, in reading order", async () => {
    const buffer = await Packer.toBuffer(buildDocxDocument(blocks, template, "a4", "CV"))
    const { value } = await mammoth.extractRawText({ buffer })
    expectInOrder(value, expectedLines)
  })

  it("DOCX bullets are real list items and headings are Heading 1", async () => {
    const buffer = await Packer.toBuffer(buildDocxDocument(blocks, template, "letter", "CV"))
    const { value: html } = await mammoth.convertToHtml({ buffer })
    expect(html).toContain("<li>Led the onboarding redesign</li>")
    expect(html).toMatch(/<h1>(<strong>)?Experience(<\/strong>)?<\/h1>/)
    expect(html).not.toMatch(/<table|<img/)
  })

  it("PDF text is selectable and extracts in reading order", async () => {
    registerPdfFonts(join(process.cwd(), "public", "fonts"))
    const buffer = await renderToBuffer(<CvPdf blocks={blocks} template={template} paperSize="a4" title="CV" />)
    const pdf = await getDocument({ data: new Uint8Array(buffer) }).promise
    let text = ""
    for (let p = 1; p <= pdf.numPages; p++) {
      const content = await (await pdf.getPage(p)).getTextContent()
      text += content.items.map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : "") : "")).join("") + "\n"
    }
    expectInOrder(text.replace(/•\s*/g, ""), expectedLines)
  })
})
