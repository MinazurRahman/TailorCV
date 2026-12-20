"use client"

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { buildDocument, buildLetterDocument, type Block } from "@/lib/export/document"
import { paginate } from "@/lib/export/paginate"
import { PAPER, TEMPLATES, type Template } from "@/lib/export/templates"
import type { Cv } from "@/lib/schema/cv"
import { highlightPattern, PaperBlock } from "./paper-block"

const PX_PER_PT = 96 / 72

/** The CV as real pages: measured off-screen at 100%, split with the export page-break rules, then drawn at `zoom`. */
export function CvPaper({
  cv,
  zoom,
  onPageCount,
  highlight,
  changed,
  letter,
}: {
  cv: Cv
  /** Show the CV's cover letter instead of the CV. */
  letter?: boolean
  zoom: number
  onPageCount?: (pages: number) => void
  highlight?: string[]
  /** Text of blocks to shade as changed, for reviewing tailoring. */
  changed?: Set<string>
}) {
  const pattern = useMemo(() => highlightPattern(highlight ?? []), [highlight])
  const blocks = useMemo(() => (letter ? buildLetterDocument(cv) : buildDocument(cv)), [cv, letter])
  const template = TEMPLATES[cv.meta.templateId]
  const paper = PAPER[cv.meta.paperSize]
  const contentHeightPx = (paper.heightPt - 2 * template.marginPt) * PX_PER_PT
  const measureRef = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState<number[][] | null>(null)

  useLayoutEffect(() => {
    let active = true
    const measure = () => {
      const el = measureRef.current
      if (!el || !active) return
      const heights = Array.from(el.children, (child) => child.getBoundingClientRect().height)
      setPages(paginate(blocks.map((b, i) => ({ kind: b.kind, height: heights[i] })), contentHeightPx))
    }
    measure()
    // Measure again once Arimo has loaded, since fallback fonts wrap differently.
    document.fonts.ready.then(measure)
    return () => {
      active = false
    }
  }, [blocks, template, contentHeightPx])

  useEffect(() => {
    if (pages) onPageCount?.(pages.length)
  }, [pages, onPageCount])

  const sheet = { width: `${paper.widthPt}pt`, height: `${paper.heightPt}pt`, padding: `${template.marginPt}pt` }

  return (
    <>
      {/* Zero-size clipped wrapper so the measuring copy never adds scroll area. */}
      <div aria-hidden className="pointer-events-none invisible absolute top-0 left-0 size-0 overflow-hidden">
        <div ref={measureRef} className="font-paper" style={{ width: `${paper.widthPt - 2 * template.marginPt}pt` }}>
          {blocks.map((block, i) => (
            <PaperBlock key={i} block={block} template={template} measuring />
          ))}
        </div>
      </div>

      {!pages ? (
        <Skeleton className="mx-auto rounded-paper" style={{ ...sheet, zoom }} />
      ) : (
        <div className="flex flex-col items-center-safe gap-6">
          {pages.map((indexes, p) => (
            <div key={p} className="flex flex-col items-center-safe gap-2">
              <article
                aria-label={`CV preview, page ${p + 1} of ${pages.length}`}
                className="overflow-hidden rounded-paper bg-paper font-paper text-paper-ink shadow-paper"
                style={{ ...sheet, zoom }}
              >
                {blocks.length === 0 ? (
                  <p className="pt-24 text-center font-sans text-body text-ink-muted">Your CV appears here as you fill it in.</p>
                ) : (
                  <PageBlocks blocks={indexes.map((i) => blocks[i])} template={template} highlight={pattern} changed={changed} />
                )}
              </article>
              {pages.length > 1 && (
                <p className="text-small text-ink-muted tabular-nums">
                  Page {p + 1} of {pages.length}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  )
}

/** Renders a page's blocks, wrapping runs of bullets in a real list. */
function PageBlocks({
  blocks,
  template,
  highlight,
  changed,
}: {
  blocks: Block[]
  template: Template
  highlight: RegExp | null
  changed?: Set<string>
}) {
  const out: React.ReactNode[] = []
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].kind !== "bullet") {
      out.push(<PaperBlock key={i} block={blocks[i]} template={template} highlight={highlight} changed={changed?.has(blocks[i].text)} />)
      continue
    }
    const start = i
    while (i + 1 < blocks.length && blocks[i + 1].kind === "bullet") i++
    out.push(
      <ul key={start} className="m-0 list-none p-0">
        {blocks.slice(start, i + 1).map((b, j) => (
          <PaperBlock key={j} block={b} template={template} highlight={highlight} changed={changed?.has(b.text)} />
        ))}
      </ul>
    )
  }
  return out
}
