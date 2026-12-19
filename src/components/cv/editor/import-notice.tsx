"use client"

import { Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useEditor } from "./context"

/** Shown on a CV created from an uploaded file until the person dismisses it (TASKS.md Phase 6). */
export function ImportNotice() {
  const { cv, update } = useEditor()
  const imported = cv.meta.imported
  if (!imported) return null
  return (
    <div role="status" className="mx-4 mt-4 flex gap-3 rounded-panel border border-line bg-primary-soft p-4 sm:mx-6">
      <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-body font-medium text-ink">Imported from your file. Check each section.</p>
        {imported.uncertain.length > 0 && (
          <div className="flex flex-col gap-1">
            <p className="text-small text-ink">Check these first:</p>
            <ul className="flex list-disc flex-col gap-0.5 pl-5 text-small text-ink">
              {imported.uncertain.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <Button
            size="compact"
            variant="ghost"
            onClick={() => update((c) => ({ ...c, meta: { ...c.meta, imported: undefined } }))}
          >
            I&apos;ve checked it
          </Button>
        </div>
      </div>
    </div>
  )
}
