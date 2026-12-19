"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { DragHandle, SortableList } from "./sortable"

/**
 * Reorderable list of entries (jobs, schools, projects...). Each row shows a two-line summary
 * and opens in place to show its fields.
 */
export function EntryList<T extends { id: string }>({
  items,
  noun,
  summary,
  onAdd,
  onMove,
  onRemove,
  children,
}: {
  items: T[]
  /** Lower-case name of one entry, e.g. "experience", "school", "project". */
  noun: string
  summary: (item: T) => { title: string; detail?: string }
  /** Adds an entry and returns its id. */
  onAdd: () => string
  onMove: (from: number, to: number) => void
  onRemove: (id: string) => void
  children: (item: T, options: { autoFocus: boolean }) => React.ReactNode
}) {
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [justAdded, setJustAdded] = useState<string | null>(null)
  const toggle = (id: string) =>
    setOpen((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <div className="flex flex-col gap-3">
      {items.length > 0 && (
        <SortableList
          items={items}
          onMove={onMove}
          itemLabel={(item) => summary(item).title}
          className="divide-y divide-line rounded-panel border border-line bg-surface"
        >
          {(item, handle) => {
            const { title, detail } = summary(item)
            const isOpen = open.has(item.id)
            const panelId = `entry-${item.id}`
            return (
              <>
                <div className="flex items-center gap-1 py-1.5 pr-2 pl-1">
                  <DragHandle label={title} {...handle} />
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggle(item.id)}
                    className="flex min-h-10 min-w-0 flex-1 items-center gap-3 rounded-control px-2 py-1 text-left hover:bg-surface-sunken"
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium text-ink">{title}</span>
                      {detail && <span className="truncate text-small text-ink-muted">{detail}</span>}
                    </span>
                    <ChevronDown
                      aria-hidden
                      className={cn("size-4 shrink-0 text-ink-muted transition-transform duration-150", isOpen && "rotate-180")}
                    />
                  </button>
                </div>
                {isOpen && (
                  <div id={panelId} className="grid gap-4 px-4 pt-2 pb-4 sm:grid-cols-2 sm:pl-11">
                    {children(item, { autoFocus: item.id === justAdded })}
                    <div className="sm:col-span-2">
                      <Button variant="ghost" size="compact" onClick={() => onRemove(item.id)}>
                        Remove {noun}
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )
          }}
        </SortableList>
      )}
      <div>
        <Button
          variant="secondary"
          size="compact"
          onClick={() => {
            const id = onAdd()
            setOpen((s) => new Set(s).add(id))
            setJustAdded(id)
          }}
        >
          Add {noun}
        </Button>
      </div>
    </div>
  )
}
