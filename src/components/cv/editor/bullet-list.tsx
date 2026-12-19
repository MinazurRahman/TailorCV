"use client"

import { useState } from "react"
import { arrayMove } from "@dnd-kit/sortable"
import { toast } from "sonner"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { fieldClasses } from "@/components/ui/input"
import { emptyLineItem, type LineItem } from "@/lib/schema/cv"
import { cn } from "@/lib/utils"
import { DragHandle, SortableList } from "./sortable"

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
}: {
  id: string
  label: string
  helper?: string
  items: LineItem[]
  setItems: (change: (items: LineItem[]) => LineItem[]) => void
}) {
  const [focusId, setFocusId] = useState<string | null>(null)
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
            return (
              <div className="flex items-start gap-1">
                <DragHandle label={name(index)} {...handle} />
                <textarea
                  aria-label={`${label}, item ${index + 1}`}
                  value={item.text}
                  rows={1}
                  autoFocus={item.id === focusId}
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
