"use client"

import { useSyncExternalStore } from "react"
import { create } from "zustand"
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware"
import { cvSchema, defaultPaperSize, emptyCv, newId, type Cv } from "@/lib/schema/cv"

export const STORAGE_KEY = "tailorcv:cvs"
const QUARANTINE_KEY = "tailorcv:unreadable"
const VERSION = 2

type CvState = {
  cvs: Record<string, Cv>
  /** True when the browser refused the last write (storage full or blocked). */
  saveFailed: boolean
  createCv: (name?: string) => string
  duplicateCv: (id: string) => string | undefined
  renameCv: (id: string, name: string) => void
  deleteCv: (id: string) => void
  /** Stores a CV exactly as given: Undo after delete, and saving a tailored CV. */
  putCv: (cv: Cv) => void
  updateCv: (id: string, change: (cv: Cv) => Cv) => void
}

// Writes go through here so a full or blocked localStorage shows up in the UI instead of silently losing edits.
const safeLocalStorage: StateStorage = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value)
      if (useCvStore.getState().saveFailed) useCvStore.setState({ saveFailed: false })
    } catch {
      // Only on change: setState triggers another write, which would fail again.
      if (!useCvStore.getState().saveFailed) useCvStore.setState({ saveFailed: true })
    }
  },
  removeItem: (key) => localStorage.removeItem(key),
}

/**
 * Keeps only records that match the current schema. Anything unreadable is moved to a
 * separate key rather than deleted, so a schema bug never destroys someone's CV.
 */
export function sanitizePersisted(raw: unknown): { cvs: Record<string, Cv>; unreadable: unknown[] } {
  const input = (raw as { cvs?: unknown } | null)?.cvs
  const cvs: Record<string, Cv> = {}
  const unreadable: unknown[] = []
  if (input && typeof input === "object") {
    for (const value of Object.values(input)) {
      const parsed = cvSchema.safeParse(value)
      if (parsed.success) cvs[parsed.data.meta.id] = parsed.data
      else unreadable.push(value)
    }
  }
  return { cvs, unreadable }
}

/** Upgrades stored data one version at a time. Anything still invalid afterwards is quarantined by merge. */
export function migratePersisted(persisted: unknown, version: number) {
  const state = (persisted ?? {}) as { cvs?: Record<string, { meta?: Record<string, unknown> }> }
  if (version < 2) {
    // v2 added meta.paperSize.
    for (const cv of Object.values(state.cvs ?? {})) if (cv?.meta) cv.meta.paperSize ??= "a4"
  }
  return state as { cvs: Record<string, Cv> }
}

const touch = (cv: Cv): Cv => ({ ...cv, meta: { ...cv.meta, updatedAt: new Date().toISOString() } })

export const useCvStore = create<CvState>()(
  persist(
    (set, get) => ({
      cvs: {},
      saveFailed: false,
      createCv: (name) => {
        const cv = emptyCv(name, undefined, defaultPaperSize(typeof navigator === "undefined" ? "" : navigator.language))
        set((s) => ({ cvs: { ...s.cvs, [cv.meta.id]: cv } }))
        return cv.meta.id
      },
      duplicateCv: (id) => {
        const source = get().cvs[id]
        if (!source) return undefined
        const now = new Date().toISOString()
        const copy: Cv = structuredClone(source)
        copy.meta = { ...copy.meta, id: newId(), name: `${source.meta.name} (copy)`, createdAt: now, updatedAt: now }
        set((s) => ({ cvs: { ...s.cvs, [copy.meta.id]: copy } }))
        return copy.meta.id
      },
      renameCv: (id, name) => get().updateCv(id, (cv) => ({ ...cv, meta: { ...cv.meta, name } })),
      deleteCv: (id) =>
        set((s) => {
          const cvs = { ...s.cvs }
          delete cvs[id]
          return { cvs }
        }),
      putCv: (cv) => set((s) => ({ cvs: { ...s.cvs, [cv.meta.id]: cv } })),
      updateCv: (id, change) =>
        set((s) => {
          const cv = s.cvs[id]
          return cv ? { cvs: { ...s.cvs, [id]: touch(change(cv)) } } : s
        }),
    }),
    {
      name: STORAGE_KEY,
      version: VERSION,
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (s) => ({ cvs: s.cvs }),
      migrate: migratePersisted,
      merge: (persisted, current) => {
        const { cvs, unreadable } = sanitizePersisted(persisted)
        if (unreadable.length) {
          try {
            localStorage.setItem(QUARANTINE_KEY, JSON.stringify(unreadable))
          } catch {
            // Nothing more we can do without storage; the readable CVs still load.
          }
        }
        return { ...current, cvs }
      },
    }
  )
)

/** False during server render and the first client render, true once localStorage has been read. */
export function useCvStoreHydrated() {
  return useSyncExternalStore(
    (onChange) => useCvStore.persist.onFinishHydration(onChange),
    () => useCvStore.persist.hasHydrated(),
    () => false
  )
}
