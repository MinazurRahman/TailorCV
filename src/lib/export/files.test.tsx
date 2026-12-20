import { join } from "node:path"
import { renderToBuffer } from "@react-pdf/renderer"
import { Packer } from "docx"
import mammoth from "mammoth"
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs"
import { describe, expect, it } from "vitest"
import { fullCv, TINY_JPEG } from "@/test/fixtures"
import { buildDocument } from "./document"
import { buildDocxDocument } from "./docx"
import { CvPdf, registerPdfFonts } from "./pdf"
import { TEMPLATES } from "./templates"

// Reads the generated files back the way an applicant tracking system would: as extracted text.
const cv = fullCv()
cv.basics.name = "Łukasz Nguyễn"
const blocks = buildDocument(cv)
// What the reader sees: links show their names in DOCX and PDF (TXT spells the addresses out).
const expectedLines = blocks.map((b) => (b.parts ? b.parts.map((p) => p.text).join("") : b.text)).filter(Boolean)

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

describe("links and photo in the files", () => {
  const profile = fullCv()
  profile.meta.templateId = "profile"
  profile.basics.photo = TINY_JPEG
  profile.projects = [{ id: "p1", name: "Trip planner", description: "Plans trips.", bullets: [], link: "trips.example.com", repo: "github.com/jane/trips" }]
  const profileBlocks = buildDocument(profile)

  it("DOCX has clickable links and the photo as an inline image", async () => {
    const buffer = await Packer.toBuffer(buildDocxDocument(profileBlocks, TEMPLATES.profile, "a4", "CV"))
    const { value: html } = await mammoth.convertToHtml({ buffer })
    expect(html).toContain('<a href="https://linkedin.com/in/jane/">LinkedIn</a>')
    expect(html).toContain('<a href="https://github.com/jane/trips">Code</a>')
    expect(html).toContain('<a href="mailto:jane@example.com">')
    expect(html).toMatch(/<img src="data:image\/jpeg;base64,/)
  })

  it("PDF has link annotations behind the link names", async () => {
    registerPdfFonts(join(process.cwd(), "public", "fonts"))
    const buffer = await renderToBuffer(<CvPdf blocks={profileBlocks} template={TEMPLATES.profile} paperSize="a4" title="CV" />)
    const page = await (await getDocument({ data: new Uint8Array(buffer) }).promise).getPage(1)
    const urls = (await page.getAnnotations()).map((a) => a.url).filter(Boolean)
    expect(urls).toEqual(expect.arrayContaining(["https://linkedin.com/in/jane/", "https://trips.example.com/", "https://github.com/jane/trips"]))
    const text = (await page.getTextContent()).items.map((i) => ("str" in i ? i.str : "")).join("")
    expect(text).toContain("Live site | Code")
  })
})
