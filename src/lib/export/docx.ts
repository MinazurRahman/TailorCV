import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  LevelFormat,
  LineRuleType,
  Packer,
  Paragraph,
  TextRun,
} from "docx"
import type { PaperSize } from "@/lib/schema/cv"
import type { Block } from "./document"
import { blockStyle, BULLET_INDENT_PT, LINE_HEIGHT, PAPER, type Template } from "./templates"

// DOCX units: twips (1/20 pt) for spacing and page size, half-points for font size.
const twip = (pt: number) => Math.round(pt * 20)
const halfPt = (pt: number) => Math.round(pt * 2)

/** Real Word paragraphs and list items in Arial. Nothing goes in headers, footers, tables or text boxes. */
export function buildDocxDocument(blocks: Block[], template: Template, paperSize: PaperSize, title: string) {
  const paper = PAPER[paperSize]
  const margin = twip(template.marginPt)

  const paragraphs = blocks.map((block) => {
    const style = blockStyle(block.kind, template)
    return new Paragraph({
      heading: block.kind === "heading" ? HeadingLevel.HEADING_1 : undefined,
      numbering: block.kind === "bullet" ? { reference: "bullets", level: 0 } : undefined,
      keepNext: ["name", "headline", "heading", "title", "meta"].includes(block.kind),
      keepLines: true,
      spacing: {
        before: twip(template.gapPt[block.gap]),
        after: twip(style.afterPt),
        line: twip(style.sizePt * LINE_HEIGHT),
        lineRule: LineRuleType.EXACT,
      },
      border:
        block.kind === "heading" && template.headingRule
          ? { bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000", space: 1 } }
          : undefined,
      children: [new TextRun({ text: block.text, bold: style.bold, size: halfPt(style.sizePt) })],
    })
  })

  return new Document({
    title,
    creator: "TailorCV",
    styles: {
      default: { document: { run: { font: "Arial", size: halfPt(10.5), color: "000000" } } },
      // Override Word's blue Heading 1 so headings stay plain black Arial but keep their outline level.
      paragraphStyles: [
        {
          id: "Heading1",
          name: "Heading 1",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: { font: "Arial", bold: true, color: "000000", size: halfPt(12) },
          paragraph: { outlineLevel: 0 },
        },
      ],
    },
    numbering: {
      config: [
        {
          reference: "bullets",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: twip(BULLET_INDENT_PT), hanging: twip(BULLET_INDENT_PT) } } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: twip(paper.widthPt), height: twip(paper.heightPt) },
            margin: { top: margin, right: margin, bottom: margin, left: margin, header: 0, footer: 0 },
          },
        },
        children: paragraphs,
      },
    ],
  })
}

export function buildDocx(blocks: Block[], template: Template, paperSize: PaperSize, title: string): Promise<Blob> {
  return Packer.toBlob(buildDocxDocument(blocks, template, paperSize, title))
}
