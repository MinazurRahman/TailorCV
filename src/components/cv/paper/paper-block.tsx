import type { CSSProperties } from "react"
import type { Block } from "@/lib/export/document"
import { blockStyle, BULLET_INDENT_PT, LINE_HEIGHT, type Template } from "@/lib/export/templates"

/**
 * One block on the paper. Spacing is padding, never margin, so measured heights add up exactly
 * when pages are split. The same numbers drive the DOCX and PDF builders.
 */
export function PaperBlock({ block, template, measuring }: { block: Block; template: Template; measuring?: boolean }) {
  const s = blockStyle(block.kind, template)
  const box: CSSProperties = { paddingTop: `${template.gapPt[block.gap]}pt`, paddingBottom: `${s.afterPt}pt` }
  const text: CSSProperties = {
    fontSize: `${s.sizePt}pt`,
    fontWeight: s.bold ? 700 : 400,
    lineHeight: LINE_HEIGHT,
    overflowWrap: "anywhere",
    margin: 0,
  }

  if (block.kind === "bullet") {
    const Item = measuring ? "div" : "li"
    return (
      <Item style={{ ...box, ...text, display: "flex" }}>
        <span aria-hidden style={{ width: `${BULLET_INDENT_PT}pt`, flexShrink: 0 }}>
          {"•"}
        </span>
        <span>{block.text}</span>
      </Item>
    )
  }
  if (block.kind === "heading") {
    const Heading = measuring ? "div" : "h2"
    return (
      <div style={box}>
        <Heading
          style={{
            ...text,
            ...(template.headingRule ? { borderBottom: "0.5pt solid currentColor", paddingBottom: "1pt" } : {}),
          }}
        >
          {block.text}
        </Heading>
      </div>
    )
  }
  return (
    <div style={box}>
      <p style={text}>{block.text}</p>
    </div>
  )
}
