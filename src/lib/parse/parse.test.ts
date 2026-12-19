import { readFileSync } from "node:fs"
import { join } from "node:path"
import { renderToBuffer, Document, Page, Text } from "@react-pdf/renderer"
import mammoth from "mammoth"
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs"
import { createElement as h } from "react"
import { describe, expect, it } from "vitest"
import { makeZip, zipBombDocx } from "@/test/zip"
import { docxToText } from "./docx-text"
import { checkDocxArchive, checkFile, hasEnoughText, MAX_FILE_BYTES, ParseError, zipEntries } from "./file-check"
import { orderPageText, pdfToText } from "./pdf-text"

const fixture = (name: string) => new Uint8Array(readFileSync(join(process.cwd(), "e2e", "fixtures", name)))
const code = async (p: Promise<unknown> | (() => unknown)) => {
  try {
    await (typeof p === "function" ? p() : p)
  } catch (e) {
    return e instanceof ParseError ? e.code : `unexpected: ${String(e)}`
  }
  return "no error"
}

describe("checkFile", () => {
  const pdfHead = new TextEncoder().encode("%PDF-1.7")
  const zipHead = new Uint8Array([0x50, 0x4b, 0x03, 0x04])

  it("accepts PDF and DOCX only when extension and magic bytes agree", () => {
    expect(checkFile("cv.pdf", 1000, pdfHead)).toBe("pdf")
    expect(checkFile("CV.DOCX", 1000, zipHead)).toBe("docx")
  })

  it("rejects a renamed executable, a mismatched extension and other types", async () => {
    const exe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]) // "MZ"
    expect(await code(() => checkFile("cv.pdf", 1000, exe))).toBe("unsupported_type")
    expect(await code(() => checkFile("cv.docx", 1000, pdfHead))).toBe("unsupported_type")
    expect(await code(() => checkFile("cv.doc", 1000, zipHead))).toBe("unsupported_type")
    expect(await code(() => checkFile("cv.zip", 1000, zipHead))).toBe("unsupported_type")
  })

  it("rejects an oversized or empty file before reading it", async () => {
    expect(await code(() => checkFile("cv.pdf", MAX_FILE_BYTES + 1, pdfHead))).toBe("too_large")
    expect(await code(() => checkFile("cv.pdf", 0, pdfHead))).toBe("empty")
  })
})

describe("DOCX archive guard", () => {
  it("reads entry sizes from the central directory without decompressing", () => {
    expect(zipEntries(fixture("cv-with-dates.docx")).some((e) => e.name === "word/document.xml")).toBe(true)
  })

  it("rejects a deeply compressed DOCX (zip bomb) before extraction", async () => {
    const bomb = new Uint8Array(zipBombDocx())
    expect(bomb.length).toBeLessThan(200 * 1024)
    expect(await code(() => checkDocxArchive(bomb))).toBe("too_complex")
    expect(await code(docxToText(mammoth, bomb))).toBe("too_complex")
  })

  it("rejects a ZIP that isn't a Word document, and a truncated archive", async () => {
    expect(await code(() => checkDocxArchive(new Uint8Array(makeZip([{ name: "a.txt", data: Buffer.from("hi") }]))))).toBe("unreadable")
    expect(await code(() => checkDocxArchive(fixture("cv-with-dates.docx").slice(0, 2000)))).toBe("unreadable")
  })
})

describe("PDF extraction", () => {
  it("reads a single-column CV in order, keeping right-aligned dates on their line", async () => {
    const text = await pdfToText(pdfjs, fixture("cv-single-column.pdf"))
    expect(text).toMatch(/Product designer, Acme Ltd\s+Mar 2021 – Present/)
    expect(text.indexOf("Summary")).toBeLessThan(text.indexOf("Experience"))
    expect(text.indexOf("Acme Ltd")).toBeLessThan(text.indexOf("Beta Co"))
  })

  it("reads a two-column CV one column at a time instead of interleaving lines", async () => {
    const text = await pdfToText(pdfjs, fixture("cv-two-column.pdf"))
    const sidebar = ["Jane Doe", "Leeds, UK", "Skills", "Design systems"].map((s) => text.indexOf(s))
    const main = ["Summary", "Experience", "Acme Ltd", "Beta Co", "Education"].map((s) => text.indexOf(s))
    expect([...sidebar, ...main].every((i) => i >= 0)).toBe(true)
    expect(Math.max(...sidebar)).toBeLessThan(Math.min(...main))
    expect(main).toEqual([...main].sort((a, b) => a - b))
  })

  it("treats a PDF without a text layer as scanned", async () => {
    expect(hasEnoughText(await pdfToText(pdfjs, fixture("cv-scanned.pdf")))).toBe(false)
  })

  it("rejects a truncated PDF and a PDF over the page limit", async () => {
    const full = fixture("cv-single-column.pdf")
    expect(await code(pdfToText(pdfjs, full.slice(0, Math.floor(full.length * 0.4))))).toBe("unreadable")
    const long = await renderToBuffer(h(Document, null, ...Array.from({ length: 11 }, (_, i) => h(Page, { key: i }, h(Text, null, `Page ${i + 1}`)))))
    expect(await code(pdfToText(pdfjs, new Uint8Array(long)))).toBe("too_many_pages")
  })
})

describe("DOCX extraction", () => {
  it("reads a DOCX with and without dates, one paragraph per line", async () => {
    const withDates = await docxToText(mammoth, fixture("cv-with-dates.docx"))
    expect(withDates).toContain("Product designer, Acme Ltd\nMar 2021 – Present\nLed the onboarding redesign with engineering")
    const noDates = await docxToText(mammoth, fixture("cv-no-dates.docx"))
    expect(noDates).toContain("Product designer, Acme Ltd\nLed the onboarding redesign with engineering")
    expect(noDates).not.toMatch(/20\d\d/)
  })
})

describe("orderPageText", () => {
  const run = (str: string, x: number, y: number, width = str.length * 5) => ({ str, x, y, width, height: 10 })

  it("does not mistake right-aligned dates for a second column", () => {
    const runs = [
      run("Designer, Acme", 50, 700), run("Mar 2021 – Present", 450, 700, 90),
      run("Led the redesign", 50, 685),
      run("Junior designer, Beta", 50, 660), run("2018 – 2021", 485, 660, 55),
      run("Designed pages", 50, 645),
    ]
    expect(orderPageText(runs, 595)).toBe("Designer, Acme  Mar 2021 – Present\nLed the redesign\nJunior designer, Beta  2018 – 2021\nDesigned pages")
  })
})
