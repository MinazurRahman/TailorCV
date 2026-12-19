"use client"

import Link from "next/link"
import { useState } from "react"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import type { Cv } from "@/lib/schema/cv"
import { cn } from "@/lib/utils"
import { useCvStore, useCvStoreHydrated } from "@/store/cvs"

/** Loads a CV from this browser and renders children with it, or the loading and not-found states. */
export function CvGate({ id, children }: { id: string; children: (cv: Cv) => React.ReactNode }) {
  const hydrated = useCvStoreHydrated()
  const cv = useCvStore((s) => s.cvs[id])
  if (!hydrated) return <WorkspaceSkeleton />
  if (!cv)
    return (
      <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="pb-6 text-page font-semibold text-ink">CV not found</h1>
        <EmptyState action={<Link href="/cvs" className={buttonVariants()}>Go to My CVs</Link>}>
          This CV isn&apos;t stored in this browser. CVs stay on the device and browser where you created them.
        </EmptyState>
      </div>
    )
  return children(cv)
}

/**
 * Full-width workspace: header with title, status and one action, then a 45/55 split.
 * Below 1024px a segmented control switches between the two panels.
 */
export function WorkspaceFrame({
  title,
  status,
  action,
  subheader,
  leftKey,
  leftName,
  left,
  right,
}: {
  title: string
  status?: React.ReactNode
  action?: React.ReactNode
  /** A row under the title, such as the tailoring stepper. */
  subheader?: React.ReactNode
  /** Changing this resets the left panel, including its scroll position (e.g. per tailoring step). */
  leftKey?: string
  leftName: string
  left: React.ReactNode
  right: React.ReactNode
}) {
  const [view, setView] = useState<"left" | "right">("left")
  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col lg:h-dvh lg:min-h-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface px-4 py-3 sm:px-6">
        <h1 className="min-w-0 flex-1 truncate text-section font-semibold text-ink">{title}</h1>
        {status}
        {action}
        {subheader && <div className="w-full">{subheader}</div>}
        <div role="group" aria-label="View" className="flex w-full rounded-control border border-line-strong p-0.5 lg:hidden">
          {(["left", "right"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className="h-9 flex-1 rounded-[4px] text-body text-ink-muted aria-pressed:bg-ink aria-pressed:font-medium aria-pressed:text-surface pointer-coarse:h-10"
            >
              {v === "left" ? leftName : "Preview"}
            </button>
          ))}
        </div>
      </div>
      {/* Panels are positioned so visually hidden text inside them can't extend the page's scroll area. */}
      <div className="grid flex-1 lg:min-h-0 lg:grid-cols-[45fr_55fr] lg:grid-rows-[minmax(0,1fr)]">
        <section
          key={leftKey}
          aria-label={leftName}
          className={cn("relative bg-surface lg:block lg:overflow-y-auto lg:border-r lg:border-line", view === "left" ? "block" : "hidden")}
        >
          {left}
        </section>
        <section
          aria-label="Preview"
          className={cn("relative min-h-[70dvh] min-w-0 lg:block lg:min-h-0", view === "right" ? "block" : "hidden")}
        >
          {right}
        </section>
      </div>
    </div>
  )
}

export function WorkspaceSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-6" aria-busy>
      <Skeleton className="h-7 w-64" />
      <div className="grid gap-6 lg:grid-cols-[45fr_55fr]">
        <div className="flex flex-col gap-3">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
        <Skeleton className="hidden aspect-[210/297] w-full max-w-[640px] lg:block" />
      </div>
    </div>
  )
}
