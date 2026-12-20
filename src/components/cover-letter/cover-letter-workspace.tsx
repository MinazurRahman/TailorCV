"use client"

import Link from "next/link"
import { useState } from "react"
import { TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { Button, buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Textarea } from "@/components/ui/textarea"
import { PreviewPane } from "@/components/cv/paper/preview-pane"
import { WorkspaceFrame, WorkspaceSkeleton } from "@/components/cv/workspace-frame"
import { AiErrorNotice, ProgressList, useCountdown } from "@/components/tailor/ai-feedback"
import { useAiCall } from "@/components/tailor/use-ai-call"
import { roleLabel, type CoverLetterResponse } from "@/lib/ai/schemas"
import { letterFlags } from "@/lib/ai/validate"
import { createExportFile, FORMATS, saveBlob, type ExportFormat } from "@/lib/export/export-file"
import type { Cv } from "@/lib/schema/cv"
import { useCvStore, useCvStoreHydrated } from "@/store/cvs"

const STEPS = ["Reading the job and your CV", "Writing the letter"] as const

function setParagraphs(cv: Cv, paragraphs: string[]) {
  useCvStore.getState().updateCv(cv.meta.id, (c) => ({ ...c, coverLetter: { paragraphs, updatedAt: new Date().toISOString() } }))
}

/**
 * A cover letter for the job a CV was tailored to. The model writes body paragraphs from the CV only;
 * every paragraph is checked for claims the CV doesn't support, and the flags update as the person edits.
 */
export function CoverLetterWorkspace({ id }: { id: string }) {
  const hydrated = useCvStoreHydrated()
  const cv = useCvStore((s) => s.cvs[id])
  const ai = useAiCall()
  const wait = useCountdown(ai.retryAt)
  const [downloading, setDownloading] = useState<ExportFormat | null>(null)

  if (!hydrated) return <WorkspaceSkeleton />
  if (!cv)
    return (
      <div className="p-6">
        <EmptyState action={<Link href="/cvs" className={buttonVariants({ variant: "primary" })}>Go to My CVs</Link>}>
          This CV isn&apos;t in this browser. CVs are stored on the device where you made them.
        </EmptyState>
      </div>
    )

  const job = cv.meta.targetJob?.analysis
  const role = cv.meta.targetJob ? roleLabel(cv.meta.targetJob.title || "the job", cv.meta.targetJob.company) : ""
  const paragraphs = cv.coverLetter?.paragraphs ?? []

  async function write() {
    if (!cv || !job) return
    const previous = paragraphs
    // Only what the letter needs: no photo or old letter, and the model never gets contact details.
    const result = await ai.call<CoverLetterResponse>("/api/ai/cover-letter", {
      cv: { ...cv, basics: { ...cv.basics, photo: undefined }, coverLetter: undefined },
      job,
    })
    if (!result) return
    setParagraphs(cv, result.paragraphs.map((p) => p.text))
    if (previous.length)
      toast("New cover letter written", { action: { label: "Undo", onClick: () => setParagraphs(cv, previous) } })
    else toast.success("Cover letter written")
  }

  async function download(format: ExportFormat) {
    if (!cv) return
    setDownloading(format)
    try {
      const { blob, filename } = await createExportFile(cv, format, `${window.location.origin}/fonts`, true)
      saveBlob(blob, filename)
      toast.success(`Downloaded ${FORMATS[format].label}`)
    } catch {
      toast.error("The file couldn't be created. Try again, or choose another format.")
    } finally {
      setDownloading(null)
    }
  }

  const left = !job ? (
    <div className="p-4 sm:p-6">
      <EmptyState action={<Link href="/tailor" className={buttonVariants({ variant: "primary" })}>Tailor a CV</Link>}>
        A cover letter is written for one job. Tailor this CV to a job first, then write its cover letter from the tailored copy.
      </EmptyState>
    </div>
  ) : (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <div className="flex flex-col gap-2">
        <p className="text-body text-ink">
          For <span className="font-medium">{role}</span>, written from <span className="font-medium">{cv.meta.name}</span>.
        </p>
        <p className="max-w-[70ch] text-small text-ink-muted">
          The letter uses only what is in your CV. Your name and contact details are added here and aren&apos;t sent to the AI. Check
          every sentence before you send it.
        </p>
        <div>
          <Button variant={paragraphs.length ? "secondary" : "primary"} onClick={write} disabled={ai.running || wait > 0}>
            {paragraphs.length ? "Write it again" : "Write cover letter"}
          </Button>
        </div>
        {ai.running && <ProgressList steps={STEPS} current={1} />}
        {ai.gate}
        {ai.error && <AiErrorNotice error={ai.error} secondsLeft={wait} />}
      </div>

      {paragraphs.length > 0 && (
        <>
          <section aria-labelledby="letter-heading" className="flex flex-col gap-4">
            <div>
              <h2 id="letter-heading" className="text-panel font-semibold text-ink">
                Your letter
              </h2>
              <p className="text-small text-ink-muted">Edit freely. Changes are saved in this browser. Empty paragraphs are left out.</p>
            </div>
            {paragraphs.map((text, i) => {
              const flags = letterFlags(cv, job, text)
              const flagsId = `letter-p${i}-flags`
              return (
                <div key={i} className="flex flex-col gap-1.5">
                  <label htmlFor={`letter-p${i}`} className="text-small font-medium text-ink">
                    Paragraph {i + 1}
                  </label>
                  <Textarea
                    id={`letter-p${i}`}
                    value={text}
                    maxLength={1500}
                    aria-describedby={flags.length ? flagsId : undefined}
                    onChange={(e) => setParagraphs(cv, paragraphs.map((p, j) => (j === i ? e.target.value : p)))}
                    className="min-h-28"
                  />
                  {flags.length > 0 && (
                    <div id={flagsId} className="flex gap-2 rounded-control border border-warning/40 bg-warning-soft px-3 py-2 text-small text-ink">
                      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
                      <div className="flex flex-col gap-0.5">
                        <p className="font-medium">Check this before sending</p>
                        <ul className="flex flex-col gap-0.5">
                          {flags.map((f) => (
                            <li key={f}>{f}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </section>
          <section aria-labelledby="letter-download" className="flex flex-col gap-2">
            <h2 id="letter-download" className="text-panel font-semibold text-ink">
              Download
            </h2>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(FORMATS) as ExportFormat[]).map((format) => (
                <Button key={format} onClick={() => download(format)} disabled={downloading !== null}>
                  {downloading === format ? "Creating file" : `Download ${FORMATS[format].label}`}
                </Button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )

  return (
    <WorkspaceFrame
      title={`Cover letter: ${cv.meta.name}`}
      action={
        <Link href={`/cvs/${cv.meta.id}`} className={buttonVariants({ size: "compact" })}>
          Open CV
        </Link>
      }
      leftName="Letter"
      left={left}
      right={<PreviewPane cv={cv} letter />}
    />
  )
}
