"use client"

import { useEffect, useState } from "react"
import { Check, CircleAlert } from "lucide-react"
import type { ApiFailure } from "@/lib/ai/client"
import { cn } from "@/lib/utils"

export const AI_STEPS = ["Analyzing the job", "Matching your experience", "Rewriting sections"] as const

/**
 * The determinate-feeling progress list from design.md: finished steps get a check, the current
 * step says so in words. No spinner, no animation.
 */
export function ProgressList({ current, steps = AI_STEPS }: { current: number; steps?: readonly string[] }) {
  return (
    <ol aria-live="polite" className="flex flex-col gap-2 rounded-panel border border-line bg-surface p-4">
      {steps.map((label, i) => {
        const state = i < current ? "done" : i === current ? "current" : "todo"
        return (
          <li key={label} className={cn("flex items-center gap-2 text-body", state === "todo" ? "text-ink-faint" : "text-ink")}>
            <span className="flex size-5 shrink-0 items-center justify-center" aria-hidden>
              {state === "done" ? <Check className="size-4 text-success" /> : <span className={cn("size-2 rounded-full", state === "current" ? "bg-primary" : "bg-line-strong")} />}
            </span>
            <span className={cn(state === "current" && "font-medium")}>{label}</span>
            <span className="sr-only">{state === "done" ? ", done" : state === "current" ? ", in progress" : ""}</span>
            {state === "current" && <span className="text-small text-ink-muted" aria-hidden>In progress</span>}
          </li>
        )
      })}
    </ol>
  )
}

/** Whole seconds left until `retryAt` (a timestamp), updating once a second. */
export function useCountdown(retryAt: number | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!retryAt) return
    const tick = () => setNow(Date.now())
    const first = setTimeout(tick, 0)
    const timer = setInterval(tick, 1000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [retryAt])
  return retryAt ? Math.max(0, Math.ceil((retryAt - now) / 1000)) : 0
}

export function AiErrorNotice({ error, secondsLeft }: { error: ApiFailure; secondsLeft: number }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-panel border border-danger/30 bg-danger-soft p-4 text-body text-ink">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
      <div className="flex flex-col gap-0.5">
        <p>{error.message}</p>
        {secondsLeft > 0 && (
          <p className="text-small text-ink-muted tabular-nums">
            You can try again in {secondsLeft} {secondsLeft === 1 ? "second" : "seconds"}.
          </p>
        )}
      </div>
    </div>
  )
}
