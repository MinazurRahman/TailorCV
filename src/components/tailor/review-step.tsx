"use client"

import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { applyChanges } from "@/lib/ai/changes"
import { roleLabel, type ReviewedChange } from "@/lib/ai/schemas"
import { matchCv } from "@/lib/match/score"
import { newId, type Cv } from "@/lib/schema/cv"
import { useCvStore } from "@/store/cvs"
import { useTailorStore, type Decision } from "@/store/tailor"
import { ChangeRow } from "./change-row"

/** The changes the person accepted, with their own wording where they edited one. */
export function acceptedChanges(changes: ReviewedChange[], decisions: Record<string, Decision>) {
  return changes.flatMap((c) => {
    const d = decisions[c.id]
    if (d?.status === "accepted") return [{ path: c.path, after: c.after }]
    if (d?.status === "edited") return [{ path: c.path, after: d.after }]
    return []
  })
}

export function ReviewStep({ source, changes }: { source: Cv; changes: ReviewedChange[] }) {
  const session = useTailorStore()
  const counts = { accepted: 0, rejected: 0, pending: 0 }
  for (const c of changes) {
    const s = session.decisions[c.id]?.status
    counts[s === "rejected" ? "rejected" : s ? "accepted" : "pending"]++
  }
  const safePending = changes.filter((c) => !c.suspicious && !session.decisions[c.id])

  function save() {
    const analysis = session.analysis!
    const tailored = applyChanges(source, acceptedChanges(changes, session.decisions))
    const now = new Date().toISOString()
    const existing = session.resultCvId ? useCvStore.getState().cvs[session.resultCvId] : undefined
    const title = analysis.title.trim() || session.jobTitle.trim() || "the job"
    const company = analysis.company?.trim() || session.company.trim() || undefined
    const cv: Cv = {
      ...structuredClone(tailored),
      meta: {
        ...tailored.meta,
        id: existing?.meta.id ?? newId(),
        name: existing?.meta.name ?? `${source.meta.name} for ${roleLabel(title, company)}`.slice(0, 120),
        createdAt: existing?.meta.createdAt ?? now,
        updatedAt: now,
        targetJob: {
          title: title.slice(0, 160),
          company: company?.slice(0, 120),
          match: matchCv(tailored, analysis).score ?? undefined,
          sourceCvId: source.meta.id,
          analysis,
        },
        // Re-saving keeps this copy's application; a new copy never inherits the source's.
        application: existing?.meta.application,
      },
      coverLetter: existing?.coverLetter,
    }
    useCvStore.getState().putCv(cv)
    session.set({ resultCvId: cv.meta.id, step: 3 })
    toast.success(existing ? "Tailored CV updated" : "Tailored CV saved")
  }

  return (
    <div className="flex flex-col">
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3 sm:px-6">
        <p className="text-body text-ink tabular-nums" aria-live="polite">
          {counts.accepted} accepted, {counts.rejected} rejected, {counts.pending} to review
        </p>
        <Button
          size="compact"
          disabled={safePending.length === 0}
          onClick={() => safePending.forEach((c) => session.decide(c.id, { status: "accepted" }))}
        >
          Accept all
        </Button>
      </div>
      {changes.some((c) => c.suspicious) && (
        <p className="px-4 pt-3 text-small text-ink-muted sm:px-6">Accepted changes are shaded green on the CV. Accept all skips flagged changes; review each flagged change on its own.</p>
      )}

      {changes.length === 0 ? (
        <p className="p-6 text-body text-ink-muted">
          No changes were suggested: your CV already reads well for this job. You can still save it as a tailored copy.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {changes.map((c) => (
            <ChangeRow key={c.id} change={c} source={source} decision={session.decisions[c.id]} onDecide={(d) => session.decide(c.id, d)} />
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2 border-t border-line px-4 py-4 sm:px-6">
        <p className="text-small text-ink-muted">
          Saving creates a new CV with the changes you accepted. {source.meta.name} stays as it is.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={save}>
            {session.resultCvId ? "Update tailored CV" : "Save tailored CV"}
          </Button>
          <Button variant="ghost" onClick={() => session.set({ step: 1 })}>
            Back to job description
          </Button>
        </div>
      </div>
    </div>
  )
}
