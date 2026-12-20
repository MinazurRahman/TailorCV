"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { Button, buttonVariants } from "@/components/ui/button"
import { ExportPanel } from "@/components/cv/export/export-panel"
import { PreviewPane } from "@/components/cv/paper/preview-pane"
import { WorkspaceFrame, WorkspaceSkeleton } from "@/components/cv/workspace-frame"
import { applyChanges } from "@/lib/ai/changes"
import { buildDocument } from "@/lib/export/document"
import { matchCv } from "@/lib/match/score"
import { useCvStore, useCvStoreHydrated } from "@/store/cvs"
import { useTailorHydrated, useTailorStore, type TailorSession } from "@/store/tailor"
import { JobStep } from "./job-step"
import { MatchPanel } from "./match-panel"
import { acceptedChanges, ReviewStep } from "./review-step"
import { Stepper } from "./stepper"

export function TailorWorkspace() {
  const cvsHydrated = useCvStoreHydrated()
  const tailorHydrated = useTailorHydrated()
  const cvsById = useCvStore((s) => s.cvs)
  const session = useTailorStore()
  const [pageCount, setPageCount] = useState<number>()

  const cvs = useMemo(() => Object.values(cvsById).sort((a, b) => b.meta.updatedAt.localeCompare(a.meta.updatedAt)), [cvsById])
  const source = session.sourceCvId ? cvsById[session.sourceCvId] : undefined
  const result = session.resultCvId ? cvsById[session.resultCvId] : undefined

  // Default to the most recently edited CV; forget a source CV that was deleted.
  useEffect(() => {
    if (!cvsHydrated || !tailorHydrated) return
    if (!source && cvs[0]) session.set({ sourceCvId: cvs[0].meta.id, changes: null, decisions: {}, resultCvId: null, step: 1 })
  }, [cvsHydrated, tailorHydrated, source, cvs, session])

  const preview = useMemo(
    () => (source && session.changes ? applyChanges(source, acceptedChanges(session.changes, session.decisions)) : source),
    [source, session.changes, session.decisions]
  )
  // Lines on the paper that accepted changes rewrote: text that isn't in the original CV.
  const changed = useMemo(() => {
    if (!source || !preview || preview === source) return undefined
    const original = new Set(buildDocument(source).map((b) => b.text))
    return new Set(buildDocument(preview).flatMap((b) => (original.has(b.text) ? [] : [b.text])))
  }, [source, preview])
  const before = useMemo(() => (source && session.analysis ? matchCv(source, session.analysis) : null), [source, session.analysis])
  const after = useMemo(() => (preview && session.analysis ? matchCv(preview, session.analysis) : null), [preview, session.analysis])

  if (!cvsHydrated || !tailorHydrated) return <WorkspaceSkeleton />

  const step = session.step === 2 && !session.changes ? 1 : session.step === 3 && !result ? (session.changes ? 2 : 1) : session.step
  const shown = step === 3 ? result : step === 2 ? preview : source
  const shownMatch = step === 3 && result && session.analysis ? matchCv(result, session.analysis) : step === 2 ? after : before

  function startOver() {
    const snapshot: TailorSession = { ...useTailorStore.getState() }
    session.reset()
    toast("Tailoring cleared", { action: { label: "Undo", onClick: () => useTailorStore.getState().set(snapshot) } })
  }

  return (
    <WorkspaceFrame
      title="Tailor a CV"
      action={
        session.jobText || session.analysis ? (
          <Button variant="ghost" size="compact" onClick={startOver}>
            Start over
          </Button>
        ) : undefined
      }
      subheader={
        <Stepper
          current={step}
          reachable={(s) => s === 1 || (s === 2 && !!session.changes) || (s === 3 && !!result)}
          complete={(s) => (s === 1 && !!session.changes) || (s === 2 && !!result)}
          onSelect={(s) => session.set({ step: s })}
        />
      }
      leftKey={`step-${step}`}
      leftName={step === 1 ? "Job" : step === 2 ? "Changes" : "Options"}
      left={
        step === 1 ? (
          <JobStep cvs={cvs} source={source} match={before} />
        ) : step === 2 && source && session.changes ? (
          <ReviewStep source={source} changes={session.changes} />
        ) : result ? (
          <div className="flex flex-col">
            <div className="flex flex-col gap-2 border-b border-line px-4 py-4 sm:px-6">
              <p className="text-body text-ink">
                Saved as <span className="font-medium">{result.meta.name}</span>. Your original CV is unchanged.
              </p>
              <div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/cvs/${result.meta.id}`} className={buttonVariants({ size: "compact" })}>
                    Open in editor
                  </Link>
                  <Link href={`/cvs/${result.meta.id}/cover-letter`} className={buttonVariants({ size: "compact" })}>
                    Write a cover letter
                  </Link>
                  <Link href="/applications" className={buttonVariants({ size: "compact", variant: "ghost" })}>
                    Track this application
                  </Link>
                </div>
              </div>
            </div>
            <ExportPanel cv={result} pageCount={pageCount} />
          </div>
        ) : null
      }
      right={
        shown ? (
          <div className="flex h-full min-h-0 flex-col">
            {shownMatch && <MatchPanel match={shownMatch} before={step === 2 ? before?.score : undefined} />}
            <div className="min-h-0 flex-1">
              <PreviewPane
                cv={shown}
                highlight={shownMatch?.matched.map((k) => k.term)}
                changed={step === 2 ? changed : undefined}
                onPageCount={step === 3 ? setPageCount : undefined}
              />
            </div>
          </div>
        ) : null
      }
    />
  )
}
