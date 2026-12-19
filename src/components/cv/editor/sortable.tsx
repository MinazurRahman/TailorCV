"use client"

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"
import { cn } from "@/lib/utils"

type Sortable = ReturnType<typeof useSortable>
export type HandleProps = {
  ref: (el: HTMLElement | null) => void
  attributes: Sortable["attributes"]
  listeners: Sortable["listeners"]
}

/** Reorderable list. Drag with a pointer, or focus a handle and use Space, the arrow keys, then Space. */
export function SortableList<T extends { id: string }>({
  items,
  onMove,
  itemLabel,
  className,
  children,
}: {
  items: T[]
  onMove: (from: number, to: number) => void
  /** Plain-language name used in screen reader announcements, e.g. "Product designer, Acme". */
  itemLabel: (item: T) => string
  className?: string
  children: (item: T, handle: HandleProps) => React.ReactNode
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )
  const indexOf = (id: UniqueIdentifier) => items.findIndex((i) => i.id === id)
  const label = (id: UniqueIdentifier) => {
    const item = items[indexOf(id)]
    return item ? itemLabel(item) : "item"
  }
  const position = (id: UniqueIdentifier) => `position ${indexOf(id) + 1} of ${items.length}`

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${label(active.id)}, ${position(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over && over.id !== active.id ? `${label(active.id)} moved to ${position(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) => (over ? `${label(active.id)} dropped at ${position(over.id)}.` : undefined),
    onDragCancel: ({ active }) => `Reordering cancelled. ${label(active.id)} returned to its place.`,
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={{ announcements }}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id) onMove(indexOf(active.id), indexOf(over.id))
      }}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <ul className={className}>
          {items.map((item) => (
            <SortableItem key={item.id} id={item.id}>
              {(handle) => children(item, handle)}
            </SortableItem>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  )
}

function SortableItem({ id, children }: { id: string; children: (handle: HandleProps) => React.ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("relative", isDragging && "z-10 bg-surface")}
    >
      {children({ attributes, listeners, ref: setActivatorNodeRef })}
    </li>
  )
}

export function DragHandle({ label, ref, attributes, listeners }: HandleProps & { label: string }) {
  return (
    <button
      ref={ref}
      type="button"
      {...attributes}
      {...listeners}
      aria-label={`Reorder ${label}`}
      className="flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-control text-ink-muted hover:bg-surface-sunken hover:text-ink pointer-coarse:size-11"
    >
      <GripVertical aria-hidden className="size-4" />
    </button>
  )
}
