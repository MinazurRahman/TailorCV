import type { CSSProperties } from "react"
import type { Block } from "@/lib/export/document"
import { blockStyle, BULLET_INDENT_PT, HEADER_KINDS, LINE_HEIGHT, PHOTO_SIZE_PT, type Template } from "@/lib/export/templates"

/**
 * One block on the paper. Spacing is padding, never margin, so measured heights add up exactly
 * when pages are split. The same numbers drive the DOCX and PDF builders.
 */
export function PaperBlock({
  block,
  template,
  measuring,
  highlight,
  changed,
}: {
  block: Block
  template: Template
  measuring?: boolean
  /** Job keywords to mark on the paper, like a highlighter pen. */
  highlight?: RegExp | null
  /** Shade the text as an accepted change. Background only, like the marks, so layout never shifts. */
  changed?: boolean
}) {
  const shade = changed ? "bg-paper-changed box-decoration-clone" : undefined
  const s = blockStyle(block.kind, template)
  const box: CSSProperties = { paddingTop: `${template.gapPt[block.gap]}pt`, paddingBottom: `${s.afterPt}pt` }
  const text: CSSProperties = {
    fontSize: `${s.sizePt}pt`,
    fontWeight: s.bold ? 700 : 400,
    lineHeight: LINE_HEIGHT,
    overflowWrap: "anywhere",
    margin: 0,
    textAlign: HEADER_KINDS.has(block.kind) ? template.headerAlign : undefined,
  }

  if (block.kind === "photo")
    return (
      <div style={box}>
        {/* A data URL made in the browser, so next/image has nothing to optimise. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={block.src}
          alt="Profile photo"
          style={{
            display: "block",
            width: `${PHOTO_SIZE_PT}pt`,
            height: `${PHOTO_SIZE_PT}pt`,
            objectFit: "cover",
            borderRadius: "2pt",
            margin: template.headerAlign === "center" ? "0 auto" : 0,
          }}
        />
      </div>
    )

  if (block.kind === "bullet") {
    const Item = measuring ? "div" : "li"
    return (
      <Item style={{ ...box, ...text, display: "flex" }}>
        <span aria-hidden style={{ width: `${BULLET_INDENT_PT}pt`, flexShrink: 0 }}>
          {"•"}
        </span>
        <span>
          <span className={shade}>
            <Marked text={block.text} pattern={highlight} />
          </span>
        </span>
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
      <p style={text}>
        <span className={shade}>
          {block.parts ? (
            block.parts.map((part, i) =>
              part.href && !measuring ? (
                <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" className="underline">
                  {part.text}
                </a>
              ) : (
                part.text
              )
            )
          ) : (
            <Marked text={block.text} pattern={highlight} />
          )}
        </span>
      </p>
    </div>
  )
}

/** Wraps keyword matches in <mark>. Background only, so it never changes line breaks or measured height. */
function Marked({ text, pattern }: { text: string; pattern?: RegExp | null }) {
  if (!pattern) return text
  const parts = text.split(pattern)
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="bg-mark text-paper-ink">
        {part}
      </mark>
    ) : (
      part
    )
  )
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** One case-insensitive pattern for all terms, longest first, allowing simple plural and verb endings. */
export function highlightPattern(terms: string[]): RegExp | null {
  const cleaned = [...new Set(terms.map((t) => t.trim()).filter((t) => t.length > 1))].sort((a, b) => b.length - a.length)
  if (cleaned.length === 0) return null
  return new RegExp(String.raw`(?<![\p{L}\p{N}])((?:${cleaned.map(escape).join("|")})(?:s|es|ing|ed)?)(?![\p{L}\p{N}])`, "giu")
}
