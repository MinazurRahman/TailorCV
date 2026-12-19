"use client"

import { useState } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { JobAnalysis } from "@/lib/ai/schemas"
import type { KeywordResult } from "@/lib/match/score"

const SENIORITY_LABEL: Record<JobAnalysis["seniority"], string> = {
  entry: "Entry level",
  mid: "Mid level",
  senior: "Senior",
  lead: "Lead",
  executive: "Executive",
  unspecified: "Not stated",
}

/** The extracted requirements. Skill lists are editable, because they drive the match score. */
export function Requirements({ analysis, onChange }: { analysis: JobAnalysis; onChange: (next: JobAnalysis) => void }) {
  return (
    <section aria-labelledby="requirements-heading" className="flex flex-col gap-5">
      <div>
        <h2 id="requirements-heading" className="text-panel font-semibold text-ink">
          Requirements
        </h2>
        {analysis.title && (
          <p className="text-body text-ink">
            {analysis.title}
            {analysis.company ? ` at ${analysis.company}` : ""}
          </p>
        )}
        <p className="text-small text-ink-muted">Remove anything that was picked up by mistake, or add a skill the job mentions.</p>
      </div>
      <TermList id="required" label="Required skills" terms={analysis.requiredSkills} onChange={(requiredSkills) => onChange({ ...analysis, requiredSkills })} />
      <TermList id="preferred" label="Preferred skills" terms={analysis.preferredSkills} onChange={(preferredSkills) => onChange({ ...analysis, preferredSkills })} />
      {analysis.responsibilities.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-small font-medium text-ink">Responsibilities</h3>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-body text-ink">
            {analysis.responsibilities.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-body text-ink">
        <span className="text-small font-medium">Seniority: </span>
        {SENIORITY_LABEL[analysis.seniority]}
      </p>
    </section>
  )
}

function TermList({ id, label, terms, onChange }: { id: string; label: string; terms: string[]; onChange: (terms: string[]) => void }) {
  const [draft, setDraft] = useState("")
  const add = () => {
    const term = draft.trim()
    if (term && !terms.some((t) => t.toLowerCase() === term.toLowerCase())) onChange([...terms, term])
    setDraft("")
  }
  return (
    <div className="flex flex-col gap-2">
      <h3 id={`${id}-label`} className="text-small font-medium text-ink">
        {label}
      </h3>
      {terms.length > 0 ? (
        <ul aria-labelledby={`${id}-label`} className="flex flex-wrap gap-1.5">
          {terms.map((term) => (
            <li key={term} className="inline-flex h-7 items-center gap-1 rounded-tag border border-line bg-surface pl-2 text-tag font-medium text-ink">
              {term}
              <button
                type="button"
                aria-label={`Remove ${term}`}
                onClick={() => onChange(terms.filter((t) => t !== term))}
                className="flex size-7 items-center justify-center rounded-tag text-ink-muted hover:bg-surface-sunken hover:text-ink"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-small text-ink-muted">None found.</p>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <Input aria-label={`Add to ${label.toLowerCase()}`} placeholder="Add a skill" value={draft} maxLength={80} onChange={(e) => setDraft(e.target.value)} className="h-8 max-w-56" />
        <Button type="submit" size="compact" variant="ghost" disabled={!draft.trim()}>
          Add
        </Button>
      </form>
    </div>
  )
}

/** design.md 8: missing keywords are only added if the user confirms they are true. */
export function MissingKeywords({
  missing,
  confirmed,
  onChange,
}: {
  missing: KeywordResult[]
  confirmed: string[]
  onChange: (confirmed: string[]) => void
}) {
  if (missing.length === 0) return null
  return (
    <section aria-labelledby="missing-heading" className="flex flex-col gap-3">
      <div>
        <h2 id="missing-heading" className="text-panel font-semibold text-ink">
          Missing keywords
        </h2>
        <p className="max-w-[70ch] text-small text-ink-muted">
          These skills are in the job but not in your CV. Tick the ones you really have, and the suggestions may use them. Add this only if it is true for you.
        </p>
      </div>
      <ul className="flex flex-col divide-y divide-line rounded-panel border border-line bg-surface">
        {missing.map((k) => {
          const checked = confirmed.includes(k.term)
          return (
            <li key={k.term} className="flex items-center gap-3 px-4 py-2.5">
              <Label className="flex flex-1 cursor-pointer items-center gap-3 font-normal">
                <Checkbox checked={checked} onCheckedChange={(on) => onChange(on ? [...confirmed, k.term] : confirmed.filter((t) => t !== k.term))} />
                <span className="text-body text-ink">
                  I have this: <span className="font-medium">{k.term}</span>
                </span>
              </Label>
              {k.required && <span className="text-small text-ink-muted">Required</span>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
