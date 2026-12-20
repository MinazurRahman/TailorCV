"use client"

import { useCallback, useLayoutEffect, useRef, useState } from "react"
import { Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PAPER, TEMPLATES } from "@/lib/export/templates"
import { PAPER_SIZES, TEMPLATE_IDS, type Cv, type PaperSize, type TemplateId } from "@/lib/schema/cv"
import { useCvStore } from "@/store/cvs"
import { CvPaper } from "./cv-paper"

const MIN_ZOOM = 0.5
// Fit-to-width stops here: below 75% body text drops under ~10px (design.md: never shrink the paper to unreadable size).
const MIN_FIT = 0.75
const MAX_ZOOM = 2
const PX_PER_PT = 96 / 72

const templateItems = TEMPLATE_IDS.map((id) => ({ value: id, label: TEMPLATES[id].name }))
const paperItems = PAPER_SIZES.map((id) => ({ value: id, label: PAPER[id].label }))

/**
 * Toolbar plus scrollable desk with the paper. Zoom starts at "fit to width" but not below 75%,
 * so on a phone the sheet scrolls sideways inside this pane instead of shrinking to unreadable.
 */
export function PreviewPane({
  cv,
  controls,
  onPageCount,
  highlight,
  changed,
  letter,
}: {
  cv: Cv
  letter?: boolean
  controls?: boolean
  onPageCount?: (n: number) => void
  highlight?: string[]
  changed?: Set<string>
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(1)
  const [zoom, setZoom] = useState<number | null>(null)
  const [pageCount, setPageCount] = useState<number | null>(null)
  const scale = zoom ?? fit
  const sheetWidthPx = PAPER[cv.meta.paperSize].widthPt * PX_PER_PT

  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const observer = new ResizeObserver(() => {
      const available = el.clientWidth - 48
      if (available > 0) setFit(Math.min(1, Math.max(MIN_FIT, available / sheetWidthPx)))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [sheetWidthPx])

  const handlePageCount = useCallback(
    (n: number) => {
      setPageCount(n)
      onPageCount?.(n)
    },
    [onPageCount]
  )

  const step = (delta: number) => setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round((scale + delta) * 10) / 10)))
  const setMeta = (meta: Partial<Cv["meta"]>) => useCvStore.getState().updateCv(cv.meta.id, (c) => ({ ...c, meta: { ...c.meta, ...meta } }))

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface px-4 py-2">
        <div className="flex items-center gap-1" role="group" aria-label="Zoom">
          <Button variant="ghost" size="icon-compact" aria-label="Zoom out" onClick={() => step(-0.1)} disabled={scale <= MIN_ZOOM}>
            <Minus aria-hidden />
          </Button>
          <button
            type="button"
            onClick={() => setZoom(null)}
            className="h-8 w-14 rounded-control text-small text-ink tabular-nums hover:bg-surface-sunken"
            aria-label={`Zoom ${Math.round(scale * 100)}%. Fit to width`}
            title="Fit to width"
          >
            {Math.round(scale * 100)}%
          </button>
          <Button variant="ghost" size="icon-compact" aria-label="Zoom in" onClick={() => step(0.1)} disabled={scale >= MAX_ZOOM}>
            <Plus aria-hidden />
          </Button>
        </div>
        {controls && (
          <>
            <ToolbarSelect
              id="preview-template"
              label="Template"
              value={cv.meta.templateId}
              items={templateItems}
              onChange={(templateId) => setMeta({ templateId: templateId as TemplateId })}
            />
            <ToolbarSelect
              id="preview-paper"
              label="Paper"
              value={cv.meta.paperSize}
              items={paperItems}
              onChange={(paperSize) => setMeta({ paperSize: paperSize as PaperSize })}
            />
          </>
        )}
        {pageCount !== null && (
          <p className="ml-auto text-small text-ink-muted tabular-nums">
            {pageCount} {pageCount === 1 ? "page" : "pages"}
          </p>
        )}
      </div>
      <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-auto bg-canvas p-6">
        <CvPaper cv={cv} letter={letter} zoom={scale} onPageCount={handlePageCount} highlight={highlight} changed={changed} />
      </div>
    </div>
  )
}

function ToolbarSelect({
  id,
  label,
  value,
  items,
  onChange,
}: {
  id: string
  label: string
  value: string
  items: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <div className="flex items-center gap-2">
      <span id={`${id}-label`} className="text-small text-ink-muted">
        {label}
      </span>
      <Select value={value} items={items} onValueChange={(v) => v && onChange(v)}>
        <SelectTrigger aria-labelledby={`${id}-label`} className="h-8 min-w-28">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
