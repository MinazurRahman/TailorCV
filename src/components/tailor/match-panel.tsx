"use client"

import { CircleCheck, TriangleAlert } from "lucide-react"
import type { MatchResult } from "@/lib/match/score"

/**
 * design.md 4: a plain number with a thin bar (no gauge), matched and missing keywords, and a
 * disclosure that explains the score.
 */
export function MatchPanel({ match, before }: { match: MatchResult; before?: number | null }) {
  if (match.score === null) return null
  const changed = before !== undefined && before !== null && before !== match.score
  return (
    <section aria-labelledby="match-heading" className="flex flex-col gap-3 border-b border-line bg-surface px-4 py-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="match-heading" className="text-small font-medium text-ink-muted">
          Keyword match
        </h2>
        <p className="text-section font-semibold text-ink tabular-nums" aria-live="polite">
          {changed ? (
            <>
              <span className="text-ink-muted">{before}</span>
              <span className="sr-only"> before, now </span>
              <span aria-hidden className="px-1.5 text-ink-muted">→</span>
              {match.score}
            </>
          ) : (
            match.score
          )}
          <span className="sr-only"> out of 100</span>
        </p>
        <div aria-hidden className="h-1 min-w-24 flex-1 overflow-hidden rounded-full bg-surface-sunken">
          <div className="h-full rounded-full bg-ink" style={{ width: `${match.score}%` }} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <KeywordList title={`Matched (${match.matched.length})`} items={match.matched.map((k) => k.term)} kind="matched" />
        <div className="flex flex-col gap-1">
          <KeywordList title={`Missing (${match.missing.length})`} items={match.missing.map((k) => (k.required ? `${k.term} (required)` : k.term))} kind="missing" />
          {match.missing.length > 0 && <p className="text-small text-ink-muted">Add these only if they are true for you.</p>}
        </div>
      </div>

      <details className="text-small text-ink-muted">
        <summary className="w-fit cursor-pointer rounded-tag text-ink">How this is calculated</summary>
        <p className="mt-1 max-w-[70ch]">
          The score is the share of the job&apos;s skills that appear in your CV. Required skills count twice as much as preferred ones.
          Matching ignores capital letters, simple word endings and common abbreviations such as JS for JavaScript. It measures
          wording only; it doesn&apos;t predict whether an applicant tracking system or a recruiter will shortlist you.
        </p>
      </details>
    </section>
  )
}

function KeywordList({ title, items, kind }: { title: string; items: string[]; kind: "matched" | "missing" }) {
  const Icon = kind === "matched" ? CircleCheck : TriangleAlert
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-small font-medium text-ink">{title}</h3>
      {items.length === 0 ? (
        <p className="text-small text-ink-muted">None</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {items.map((term) => (
            <li
              key={term}
              className={`inline-flex h-6 items-center gap-1 rounded-tag px-2 text-tag font-medium ${kind === "matched" ? "bg-success-soft text-success" : "bg-warning-soft text-warning"}`}
            >
              <Icon aria-hidden className="size-3.5" />
              <span className="sr-only">{kind === "matched" ? "Matched: " : "Missing: "}</span>
              {term}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
