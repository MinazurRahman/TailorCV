"use client"

import { useMemo, useState } from "react"
import { arrayMove } from "@dnd-kit/sortable"
import { toast } from "sonner"
import { Lightbulb, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { fieldClasses } from "@/components/ui/input"
import { coachBullet, repeatedOpenings, type Tip } from "@/lib/coach"
import { emptyLineItem, type LineItem } from "@/lib/schema/cv"
import { cn } from "@/lib/utils"
import { useEditor } from "./context"
import { DragHandle, SortableList } from "./sortable"

// Gentle tips show only under the bullet last edited; the rest stay until they're fixed. They aren't
// hidden on blur: the layout would shift mid-click and the click would miss what it aimed at.
const WHILE_EDITING: ReadonlySet<Tip["id"]> = new Set(["number", "short"])

/**
 * Reorderable bullet points. Enter starts a new bullet below the current one,
 * because a bullet is one line of text on the CV.
 */
export function BulletList({
  id,
  label,
  helper,
  items,
  setItems,
  coach,
}: {
  id: string
  label: string
  helper?: string
  items: LineItem[]
  setItems: (change: (items: LineItem[]) => LineItem[]) => void
  /** Show writing tips under each bullet (experience and projects). */
  coach?: boolean
}) {
  const [focusId, setFocusId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const { cv } = useEditor()
  const repeats = useMemo(() => (coach ? repeatedOpenings(cv) : new Map<string, number>()), [coach, cv])
  const insertAfter = (index: number) => {
    const item = emptyLineItem()
    setItems((l) => [...l.slice(0, index + 1), item, ...l.slice(index + 1)])
    setFocusId(item.id)
  }
  const noun = label.toLowerCase().replace(/s$/, "")
  const name = (index: number) => `${noun} ${index + 1}`

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="flex flex-col gap-2 sm:col-span-2">
      <div>
        <p id={`${id}-label`} className="text-small font-medium text-ink">
          {label}
        </p>
        {helper && <p className="text-small text-ink-muted">{helper}</p>}
      </div>
      {items.length > 0 && (
        <SortableList
          items={items}
          itemLabel={(item) => name(items.indexOf(item))}
          onMove={(from, to) => setItems((l) => arrayMove(l, from, to))}
          className="flex flex-col gap-2"
        >
          {(item, handle) => {
            const index = items.indexOf(item)
            const tips = coach ? coachBullet(item.text, repeats).filter((t) => editingId === item.id || !WHILE_EDITING.has(t.id)) : []
            const tipsId = `${id}-${item.id}-tips`
            return (
              <div className="flex flex-col gap-1">
                <div className="flex items-start gap-1">
                  <DragHandle label={name(index)} {...handle} />
                  <textarea
                    aria-label={`${label}, item ${index + 1}`}
                    value={item.text}
                    rows={1}
                    autoFocus={item.id === focusId}
                    aria-describedby={tips.length ? tipsId : undefined}
                    onFocus={() => setEditingId(item.id)}
                    onChange={(e) => {
                      const text = e.target.value.replace(/\s*\n+\s*/g, " ")
                      setItems((l) => l.map((b) => (b.id === item.id ? { ...b, text } : b)))
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault()
                        insertAfter(index)
                      }
                    }}
                    className={cn(fieldClasses, "field-sizing-content min-h-9 resize-none py-1.5")}
                  />
                  <Button
                    variant="ghost"
                    size="icon-compact"
                    aria-label={`Remove ${name(index)}`}
                    onClick={() => {
                      setItems((l) => l.filter((b) => b.id !== item.id))
                      if (item.text.trim())
                        toast("Bullet removed", {
                          action: { label: "Undo", onClick: () => setItems((l) => l.toSpliced(index, 0, item)) },
                        })
                    }}
                  >
                    <X aria-hidden />
                  </Button>
                </div>
                {tips.length > 0 && (
                  <ul id={tipsId} className="ml-9 mr-9 flex flex-col gap-0.5 text-small text-ink-muted">
                    {tips.map((tip) => (
                      <li key={tip.id} className="flex items-start gap-1.5">
                        <Lightbulb aria-hidden className="mt-0.5 size-3.5 shrink-0 text-warning" />
                        {tip.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          }}
        </SortableList>
      )}
      <div>
        <Button variant="ghost" size="compact" onClick={() => insertAfter(items.length - 1)}>
          Add {noun}
        </Button>
      </div>
    </div>
  )
}
