"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { ExternalLink } from "lucide-react"
import { toast } from "sonner"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { EmptyState } from "@/components/ui/empty-state"
import { Field } from "@/components/ui/field"
import { fieldClasses, Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { PageHeader } from "@/components/shell/page-header"
import { roleLabel } from "@/lib/ai/schemas"
import { safeHref } from "@/lib/export/document"
import { APPLICATION_STATUSES, emptyApplication, type Application, type ApplicationStatus, type Cv } from "@/lib/schema/cv"
import { cn } from "@/lib/utils"
import { useCvStore, useCvStoreHydrated } from "@/store/cvs"

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  not_applied: "Not applied yet",
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  closed: "Closed",
}

const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" })
const today = () => new Date().toLocaleDateString("en-CA") // YYYY-MM-DD in local time
const applicationOf = (cv: Cv) => cv.meta.application ?? emptyApplication()

function save(cv: Cv, application: Application) {
  useCvStore.getState().updateCv(cv.meta.id, (c) => ({ ...c, meta: { ...c.meta, application } }))
}

/**
 * Every tailored CV is one application. Status changes with a plain select, so the board works from
 * the keyboard and on a phone without drag and drop. Stored with the CV, in this browser.
 */
export function ApplicationsBoard() {
  const hydrated = useCvStoreHydrated()
  const cvsById = useCvStore((s) => s.cvs)
  const tailored = useMemo(
    () => Object.values(cvsById).filter((cv) => cv.meta.targetJob).sort((a, b) => b.meta.updatedAt.localeCompare(a.meta.updatedAt)),
    [cvsById]
  )
  const [editing, setEditing] = useState<Cv | null>(null)

  const header = <PageHeader title="Applications" description="Each tailored CV is an application. Move it along as you hear back." />
  if (!hydrated)
    return (
      <>
        {header}
        <Skeleton className="h-64 w-full" />
      </>
    )
  if (tailored.length === 0)
    return (
      <>
        {header}
        <EmptyState action={<Link href="/tailor" className={buttonVariants({ variant: "primary" })}>Tailor a CV</Link>}>
          When you tailor a CV for a job, it appears here so you can track the application.
        </EmptyState>
      </>
    )

  return (
    <>
      {header}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {APPLICATION_STATUSES.map((status) => {
          const cards = tailored.filter((cv) => applicationOf(cv).status === status)
          return (
            <section key={status} aria-labelledby={`col-${status}`} className="flex flex-col gap-3 rounded-panel bg-surface-sunken/60 p-3">
              <h2 id={`col-${status}`} className="flex items-baseline justify-between text-small font-medium text-ink">
                {STATUS_LABELS[status]}
                <span className="text-ink-muted tabular-nums">{cards.length}</span>
              </h2>
              {cards.length === 0 ? (
                <p className="px-1 text-small text-ink-muted">None</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {cards.map((cv) => (
                    <ApplicationCard key={cv.meta.id} cv={cv} onEdit={() => setEditing(cv)} />
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>
      {editing && <DetailsDialog cv={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function ApplicationCard({ cv, onEdit }: { cv: Cv; onEdit: () => void }) {
  const app = applicationOf(cv)
  const job = cv.meta.targetJob!
  const title = roleLabel(job.title || "Untitled job", job.company)
  const jobHref = app.jobUrl ? safeHref(app.jobUrl) : undefined
  const selectId = `status-${cv.meta.id}`
  return (
    <li className="flex flex-col gap-2 rounded-panel border border-line bg-surface p-3">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-ink">{title}</p>
        <Link href={`/cvs/${cv.meta.id}`} className="w-fit rounded-tag text-small text-ink-muted hover:text-ink hover:underline">
          {cv.meta.name}
        </Link>
      </div>
      <dl className="flex flex-wrap gap-x-3 gap-y-0.5 text-small text-ink-muted">
        {job.match !== undefined && (
          <div className="flex gap-1">
            <dt>Match</dt>
            <dd className="text-ink tabular-nums">{job.match}</dd>
          </div>
        )}
        {app.appliedOn && (
          <div className="flex gap-1">
            <dt>Applied</dt>
            <dd className="text-ink tabular-nums">{dateFormat.format(new Date(`${app.appliedOn}T00:00`))}</dd>
          </div>
        )}
      </dl>
      {app.notes && <p className="line-clamp-2 text-small text-ink-muted">{app.notes}</p>}
      <label htmlFor={selectId} className="sr-only">
        Status for {title}
      </label>
      <select
        id={selectId}
        value={app.status}
        onChange={(e) => {
          const status = e.target.value as ApplicationStatus
          // Moving past "not applied" without a date assumes today; it can be changed in Details.
          const appliedOn = status !== "not_applied" && !app.appliedOn ? today() : app.appliedOn
          save(cv, { ...app, status, appliedOn })
          toast.success(`Moved to ${STATUS_LABELS[status]}`)
        }}
        className={cn(fieldClasses, "h-8 text-small pointer-coarse:h-11")}
      >
        {APPLICATION_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button variant="ghost" size="compact" onClick={onEdit} aria-label={`Details for ${title}`}>
          Details
        </Button>
        <Link href={`/cvs/${cv.meta.id}/cover-letter`} className="rounded-tag text-small text-primary hover:underline">
          {cv.coverLetter?.paragraphs.length ? "Cover letter" : "Write cover letter"}
        </Link>
        {jobHref && (
          <a href={jobHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-tag text-small text-primary hover:underline">
            Job post
            <ExternalLink aria-hidden className="size-3.5" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </div>
    </li>
  )
}

function DetailsDialog({ cv, onClose }: { cv: Cv; onClose: () => void }) {
  const [draft, setDraft] = useState(applicationOf(cv))
  const set = (patch: Partial<Application>) => setDraft((d) => ({ ...d, ...patch }))
  const badLink = draft.jobUrl.trim() !== "" && !safeHref(draft.jobUrl)
  const job = cv.meta.targetJob!
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {/* noValidate: the browser's own URL check rejects "jobs.example.com/1"; safeHref decides instead. */}
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (badLink) return
            save(cv, { ...draft, jobUrl: draft.jobUrl.trim(), notes: draft.notes.trim() })
            toast.success("Application saved")
            onClose()
          }}
        >
          <DialogHeader>
            <DialogTitle>{roleLabel(job.title || "Untitled job", job.company)}</DialogTitle>
            <DialogDescription>Saved with {cv.meta.name}, in this browser.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="app-status" className="text-small font-medium text-ink">
                Status
              </label>
              <select
                id="app-status"
                value={draft.status}
                onChange={(e) => set({ status: e.target.value as ApplicationStatus })}
                className={cn(fieldClasses, "h-9 pointer-coarse:h-11")}
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <Field id="app-date" label="Applied on">
              <Input type="date" value={draft.appliedOn} max={today()} onChange={(e) => set({ appliedOn: e.target.value })} />
            </Field>
          </div>
          <Field id="app-url" label="Job post link" helper="Optional." error={badLink ? "Enter a web address like jobs.example.com/123." : undefined}>
            <Input type="url" placeholder="jobs.example.com/123" maxLength={300} value={draft.jobUrl} onChange={(e) => set({ jobUrl: e.target.value })} />
          </Field>
          <Field id="app-notes" label="Notes" helper="Contacts, interview dates, what to follow up on.">
            <Textarea maxLength={2000} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} className="min-h-28" />
          </Field>
          <DialogFooter>
            <DialogClose render={<Button type="button" />}>Cancel</DialogClose>
            <Button type="submit" variant="primary">
              Save application
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
