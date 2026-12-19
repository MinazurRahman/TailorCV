import type { PaperSize, TemplateId } from "@/lib/schema/cv"
import type { BlockKind, Gap } from "./document"

/**
 * Templates differ only in spacing, heading treatment and name size (design.md section 10).
 * All values are in points so the preview (CSS pt), DOCX and PDF use the same numbers.
 */
export type Template = {
  id: TemplateId
  name: string
  description: string
  marginPt: number
  nameSizePt: number
  headingRule: boolean
  gapPt: Record<Gap, number>
}

export const BODY_SIZE_PT = 10.5
export const HEADING_SIZE_PT = 12
export const LINE_HEIGHT = 1.25
export const BULLET_INDENT_PT = 14

export const TEMPLATES: Record<TemplateId, Template> = {
  classic: {
    id: "classic",
    name: "Classic",
    description: "Balanced spacing with a thin rule under each heading.",
    marginPt: 54,
    nameSizePt: 15,
    headingRule: true,
    gapPt: { none: 0, entry: 8, section: 14 },
  },
  compact: {
    id: "compact",
    name: "Compact",
    description: "Tighter spacing and plain bold headings. Fits more on a page.",
    marginPt: 40,
    nameSizePt: 14,
    headingRule: false,
    gapPt: { none: 0, entry: 5, section: 9 },
  },
  spacious: {
    id: "spacious",
    name: "Spacious",
    description: "Generous spacing and a larger name. Best for shorter CVs.",
    marginPt: 64,
    nameSizePt: 16,
    headingRule: true,
    gapPt: { none: 0, entry: 11, section: 20 },
  },
}

export const PAPER: Record<PaperSize, { label: string; widthPt: number; heightPt: number }> = {
  a4: { label: "A4", widthPt: 595.28, heightPt: 841.89 },
  letter: { label: "US Letter", widthPt: 612, heightPt: 792 },
}

/** Per-block typography shared by every renderer. */
export function blockStyle(kind: BlockKind, t: Template) {
  switch (kind) {
    case "name":
      return { sizePt: t.nameSizePt, bold: true, afterPt: 2 }
    case "heading":
      return { sizePt: HEADING_SIZE_PT, bold: true, afterPt: 4 }
    case "title":
      return { sizePt: BODY_SIZE_PT, bold: true, afterPt: 0 }
    case "contact":
      return { sizePt: BODY_SIZE_PT, bold: false, afterPt: 0 }
    default:
      return { sizePt: BODY_SIZE_PT, bold: false, afterPt: kind === "bullet" ? 1 : 0 }
  }
}

/** Blocks that should never be the last thing on a page. */
export const KEEP_WITH_NEXT: ReadonlySet<BlockKind> = new Set(["name", "headline", "heading", "title", "meta"])
