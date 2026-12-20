import type { Cv } from "@/lib/schema/cv"
import { buildDocument, buildLetterDocument } from "./document"
import { TEMPLATES } from "./templates"
import { buildTxt } from "./txt"

export type ExportFormat = "docx" | "pdf" | "txt"

export const FORMATS: Record<ExportFormat, { label: string; description: string }> = {
  docx: { label: "DOCX", description: "Best for most job sites and for editing in Word." },
  pdf: { label: "PDF", description: "Keeps the layout fixed. Use it when a site asks for PDF." },
  txt: { label: "Plain text", description: "For pasting into application forms." },
}

/** "Jane Doe" → "Jane-Doe-CV". Keeps letters from any alphabet. */
export function exportFileName(cv: Cv) {
  const slug = (s: string) => s.replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s+/g, "-")
  const fromName = slug(cv.basics.name)
  return fromName ? `${fromName}-CV` : slug(cv.meta.name) || "CV"
}

/** Builds the file in the browser. DOCX and PDF libraries load only when needed. `letter` exports the cover letter. */
export async function createExportFile(cv: Cv, format: ExportFormat, fontBase: string, letter = false) {
  const blocks = letter ? buildLetterDocument(cv) : buildDocument(cv)
  const template = TEMPLATES[cv.meta.templateId]
  const title = `${cv.basics.name.trim() || cv.meta.name}${letter ? ", cover letter" : ""}`
  const filename = `${exportFileName(cv).replace(/-CV$|$/, letter ? "-Cover-Letter" : "$&")}.${format}`
  if (format === "txt") return { filename, blob: new Blob([buildTxt(blocks)], { type: "text/plain;charset=utf-8" }) }
  if (format === "docx") {
    const { buildDocx } = await import("./docx")
    return { filename, blob: await buildDocx(blocks, template, cv.meta.paperSize, title) }
  }
  const { buildPdf } = await import("./pdf")
  return { filename, blob: await buildPdf(blocks, template, cv.meta.paperSize, title, fontBase) }
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
