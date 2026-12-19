"use client"

import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

const STEPS = ["Job description", "Review changes", "Export"] as const

/** The tailoring flow is a real sequence, so numbering is allowed (design.md 4). */
export function Stepper({
  current,
  reachable,
  complete,
  onSelect,
}: {
  current: 1 | 2 | 3
  reachable: (step: 1 | 2 | 3) => boolean
  complete: (step: 1 | 2 | 3) => boolean
  onSelect: (step: 1 | 2 | 3) => void
}) {
  return (
    <nav aria-label="Tailoring steps">
      <ol className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {STEPS.map((label, i) => {
          const step = (i + 1) as 1 | 2 | 3
          const isCurrent = step === current
          const done = complete(step)
          const content = (
            <>
              <span
                aria-hidden
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border text-small tabular-nums",
                  isCurrent ? "border-ink bg-ink text-surface" : done ? "border-success text-success" : "border-line-strong text-ink-muted"
                )}
              >
                {done && !isCurrent ? <Check className="size-3.5" /> : step}
              </span>
              <span className={cn("text-body", isCurrent ? "font-medium text-ink" : "text-ink-muted")}>{label}</span>
              {done && <span className="sr-only">, complete</span>}
            </>
          )
          return (
            <li key={label} className="flex items-center">
              {reachable(step) && !isCurrent ? (
                <button type="button" onClick={() => onSelect(step)} className="flex min-h-9 items-center gap-2 rounded-control px-1 hover:bg-surface-sunken">
                  {content}
                </button>
              ) : (
                <span aria-current={isCurrent ? "step" : undefined} className="flex min-h-9 items-center gap-2 px-1">
                  {content}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
