"use client"

import { arrayMove } from "@dnd-kit/sortable"
import { toast } from "sonner"
import type { Cv } from "@/lib/schema/cv"
import { useEditor } from "./context"

type ListKey = "experience" | "education" | "skills" | "certifications" | "projects"

/** Edits one list section of the CV. Every write is functional so Undo never overwrites newer edits. */
export function useList<K extends ListKey>(key: K) {
  type Item = Cv[K][number]
  const { cv, update } = useEditor()
  const items = cv[key] as Item[]
  const set = (change: (items: Item[]) => Item[]) =>
    // The computed key widens the object type; the value is still the same list type.
    update((c) => ({ ...c, [key]: change(c[key] as Item[]) }) as Cv)

  return {
    items,
    add: (item: Item) => set((l) => [...l, item]),
    patch: (id: string, patch: Partial<Item>) => set((l) => l.map((i) => (i.id === id ? { ...i, ...patch } : i))),
    patchWith: (id: string, change: (item: Item) => Partial<Item>) =>
      set((l) => l.map((i) => (i.id === id ? { ...i, ...change(i) } : i))),
    move: (from: number, to: number) => set((l) => arrayMove(l, from, to)),
    remove: (id: string, what: string) => {
      const index = items.findIndex((i) => i.id === id)
      const item = items[index]
      if (!item) return
      set((l) => l.filter((i) => i.id !== id))
      toast(`${what} removed`, {
        action: { label: "Undo", onClick: () => set((l) => [...l.slice(0, index), item, ...l.slice(index)]) },
      })
    },
  }
}
