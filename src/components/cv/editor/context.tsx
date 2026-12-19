"use client"

import { createContext, useContext, useMemo } from "react"
import { cvIssues, type Cv } from "@/lib/schema/cv"
import { useCvStore } from "@/store/cvs"

type EditorValue = {
  cv: Cv
  update: (change: (cv: Cv) => Cv) => void
  /** Validation message for a path such as "basics.email" or "experience.<id>.end". */
  issue: (path: string) => string | undefined
}

const EditorContext = createContext<EditorValue | null>(null)

export function EditorProvider({ cv, children }: { cv: Cv; children: React.ReactNode }) {
  const updateCv = useCvStore((s) => s.updateCv)
  const value = useMemo<EditorValue>(() => {
    const issues = new Map(cvIssues(cv).map((i) => [i.path, i.message]))
    return { cv, update: (change) => updateCv(cv.meta.id, change), issue: (path) => issues.get(path) }
  }, [cv, updateCv])
  return <EditorContext value={value}>{children}</EditorContext>
}

export function useEditor() {
  const value = useContext(EditorContext)
  if (!value) throw new Error("useEditor must be used inside EditorProvider")
  return value
}
