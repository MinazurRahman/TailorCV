"use client"

import { useSyncExternalStore } from "react"
import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import type { JobAnalysis, ReviewedChange } from "@/lib/ai/schemas"

// The tailoring session in progress. Kept in this browser only, so a reload doesn't lose a
// job analysis or a set of suggestions (each costs an AI call).

export type Decision = { status: "accepted" | "rejected" } | { status: "edited"; after: string }

export type TailorSession = {
  sourceCvId: string | null
  jobText: string
  jobTitle: string
  company: string
  analysis: JobAnalysis | null
  /** Missing keywords the user ticked as true for them. */
  confirmed: string[]
  changes: ReviewedChange[] | null
  decisions: Record<string, Decision>
  /** The tailored CV saved from this session; saving again updates it instead of creating another. */
  resultCvId: string | null
  step: 1 | 2 | 3
}

const empty: TailorSession = {
  sourceCvId: null,
  jobText: "",
  jobTitle: "",
  company: "",
  analysis: null,
  confirmed: [],
  changes: null,
  decisions: {},
  resultCvId: null,
  step: 1,
}

type TailorState = TailorSession & {
  set: (patch: Partial<TailorSession>) => void
  decide: (changeId: string, decision: Decision | null) => void
  reset: () => void
}

export const useTailorStore = create<TailorState>()(
  persist(
    (set) => ({
      ...empty,
      set: (patch) => set(patch),
      decide: (changeId, decision) =>
        set((s) => {
          const decisions = { ...s.decisions }
          if (decision) decisions[changeId] = decision
          else delete decisions[changeId]
          return { decisions }
        }),
      reset: () => set(empty),
    }),
    {
      name: "tailorcv:tailor",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Persist the data only, not the action functions.
      partialize: (s) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== "function")) as TailorSession,
    }
  )
)

export function useTailorHydrated() {
  return useSyncExternalStore(
    (onChange) => useTailorStore.persist.onFinishHydration(onChange),
    () => useTailorStore.persist.hasHydrated(),
    () => false
  )
}
