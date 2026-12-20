"use client"

import Link from "next/link"
import { useState } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Field } from "@/components/ui/field"
import { fieldClasses, Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { JobAnalysis, TailorResponse } from "@/lib/ai/schemas"
import type { MatchResult } from "@/lib/match/score"
import type { Cv } from "@/lib/schema/cv"
import { TEXT_LIMITS } from "@/lib/security/limits"
import { cn } from "@/lib/utils"
import { useTailorStore } from "@/store/tailor"
import { AiErrorNotice, ProgressList, useCountdown } from "./ai-feedback"
import { MissingKeywords, Requirements } from "./requirements"
import { useAiCall } from "./use-ai-call"

export function JobStep({ cvs, source, match }: { cvs: Cv[]; source: Cv | undefined; match: MatchResult | null }) {
  const session = useTailorStore()
  const ai = useAiCall()
  const wait = useCountdown(ai.retryAt)
  // Progress list position: 0 while analyzing the job, 2 while rewriting (matching is instant).
  const [task, setTask] = useState<"analyze" | "suggest" | null>(null)
  // Only while a request is really running, not while the consent dialog is open.
  const runningStep = !ai.running ? null : task === "analyze" ? 0 : task === "suggest" ? 2 : null

  if (cvs.length === 0)
    return (
      <div className="p-4 sm:p-6">
        <EmptyState action={<Link href="/cvs" className={buttonVariants({ variant: "primary" })}>Go to My CVs</Link>}>
          Tailoring starts from one of your CVs. Create or import a CV first.
        </EmptyState>
      </div>
    )

  async function analyze() {
    setTask("analyze")
    const analysis = await ai.call<JobAnalysis>("/api/ai/analyze-job", {
      jobText: session.jobText,
      ...(session.jobTitle.trim() ? { title: session.jobTitle.trim() } : {}),
      ...(session.company.trim() ? { company: session.company.trim() } : {}),
    })
    setTask(null)
    if (analysis) session.set({ analysis, confirmed: [], changes: null, decisions: {}, resultCvId: null })
  }

  async function suggest() {
    if (!source || !session.analysis) return
    setTask("suggest")
    // The photo stays in this browser: the server never needs it (the model never gets contact
    // details either), and the changes that come back apply to the full CV here.
    const result = await ai.call<TailorResponse>("/api/ai/tailor", {
      cv: { ...source, basics: { ...source.basics, photo: undefined } },
      job: session.analysis,
      confirmedExtraSkills: session.confirmed,
    })
    setTask(null)
    if (result) session.set({ changes: result.changes, decisions: {}, resultCvId: null, step: 2 })
  }

  const chars = session.jobText.length
  const tooLong = chars > TEXT_LIMITS.jobChars
  const canAnalyze = !!source && session.jobText.trim().length >= 50 && !tooLong && !ai.running && wait === 0

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="tailor-cv" className="text-small font-medium text-ink">
          CV to tailor
        </label>
        <select
          id="tailor-cv"
          className={cn(fieldClasses, "h-9 max-w-md pointer-coarse:h-11")}
          value={session.sourceCvId ?? ""}
          onChange={(e) => session.set({ sourceCvId: e.target.value, changes: null, decisions: {}, resultCvId: null })}
        >
          {cvs.map((cv) => (
            <option key={cv.meta.id} value={cv.meta.id}>
              {cv.meta.name}
            </option>
          ))}
        </select>
        <p className="text-small text-ink-muted">Your original CV is never changed. The tailored version is saved as a new CV.</p>
      </div>

      <Field
        id="job-text"
        label="Job description"
        helper={`Paste the full job post, including its requirements. ${chars.toLocaleString()} of ${TEXT_LIMITS.jobChars.toLocaleString()} characters.`}
        error={tooLong ? `The job description is too long. Keep it under ${TEXT_LIMITS.jobChars.toLocaleString()} characters.` : undefined}
      >
        <Textarea value={session.jobText} onChange={(e) => session.set({ jobText: e.target.value })} className="min-h-56" />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="job-title" label="Job title" helper="Optional.">
          <Input value={session.jobTitle} maxLength={160} onChange={(e) => session.set({ jobTitle: e.target.value })} />
        </Field>
        <Field id="job-company" label="Company" helper="Optional.">
          <Input value={session.company} maxLength={120} onChange={(e) => session.set({ company: e.target.value })} />
        </Field>
      </div>

      <div className="flex flex-col gap-3">
        <div>
          <Button variant={session.analysis ? "secondary" : "primary"} onClick={analyze} disabled={!canAnalyze}>
            {session.analysis ? "Analyze again" : "Analyze job description"}
          </Button>
        </div>
        {runningStep !== null && <ProgressList current={runningStep} />}
        {ai.gate}
        {ai.error && <AiErrorNotice error={ai.error} secondsLeft={wait} />}
      </div>

      {session.analysis && (
        <>
          <hr className="border-line" />
          <Requirements analysis={session.analysis} onChange={(analysis) => session.set({ analysis })} />
          {match && <MissingKeywords missing={match.missing} confirmed={session.confirmed} onChange={(confirmed) => session.set({ confirmed })} />}
          <div className="flex flex-col gap-2">
            <p className="max-w-[70ch] text-small text-ink-muted">
              The suggestions only reorder, rephrase and emphasise what is already in your CV. You review every change before anything is saved.
            </p>
            <div>
              <Button variant="primary" onClick={suggest} disabled={!source || ai.running || wait > 0}>
                Suggest changes
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
