"use client"

import { useRouter } from "next/navigation"
import { useRef, useState } from "react"
import { CircleAlert } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { AiErrorNotice, ProgressList, useCountdown } from "@/components/tailor/ai-feedback"
import { useAiCall } from "@/components/tailor/use-ai-call"
import type { ParseCvResponse } from "@/lib/ai/schemas"
import { extractCvText } from "@/lib/parse/extract"
import { PARSE_ERRORS, type ParseErrorCode } from "@/lib/parse/file-check"
import { cn } from "@/lib/utils"
import { useCvStore } from "@/store/cvs"

const STEPS = ["Reading your file", "Sorting it into sections"] as const

type State =
  | { phase: "idle" }
  | { phase: "reading"; fileName: string }
  | { phase: "structuring"; fileName: string }
  | { phase: "failed"; fileName?: string; code?: ParseErrorCode; text?: string }

/**
 * Upload a CV (design.md, TASKS.md Phase 6). The file is read in this browser; only its text goes
 * to the AI. If anything fails, the person can still start from a blank CV, with the text visible.
 */
export function ImportCv() {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [state, setState] = useState<State>({ phase: "idle" })
  const [dragging, setDragging] = useState(false)
  const ai = useAiCall()
  const wait = useCountdown(ai.retryAt)

  async function handle(file: File) {
    setState({ phase: "reading", fileName: file.name })
    const extracted = await extractCvText(file)
    // Only the name is kept; the File object goes out of scope here (SECURITY.md 6).
    if (input.current) input.current.value = ""
    if (!extracted.ok) return setState({ phase: "failed", fileName: file.name, code: extracted.code, text: extracted.text })

    setState({ phase: "structuring", fileName: file.name })
    const result = await ai.call<ParseCvResponse>("/api/ai/parse-cv", { text: extracted.text })
    if (!result && ai.wasCancelled()) return setState({ phase: "idle" })
    if (!result) return setState({ phase: "failed", fileName: file.name, text: extracted.text })
    useCvStore.getState().putCv(result.cv)
    toast.success("CV imported")
    router.push(`/cvs/${result.cv.meta.id}`)
  }

  const busy = state.phase === "reading" || state.phase === "structuring"

  return (
    <div className="flex max-w-[720px] flex-col gap-6">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          if (!busy) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          const file = e.dataTransfer.files[0]
          if (file && !busy) void handle(file)
        }}
        className={cn(
          "flex flex-col items-center gap-3 rounded-panel border border-dashed px-6 py-10 text-center transition-colors duration-120",
          dragging ? "border-primary bg-primary-soft" : "border-line-strong bg-surface"
        )}
      >
        <p className="text-body text-ink">Drag a PDF or DOCX here, or</p>
        <Button variant="primary" onClick={() => input.current?.click()} disabled={busy || wait > 0}>
          Choose a file
        </Button>
        <input
          ref={input}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="sr-only"
          tabIndex={-1}
          aria-label="CV file, PDF or DOCX"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handle(file)
          }}
        />
        <p className="max-w-[60ch] text-small text-ink-muted">
          Up to 5 MB and 10 pages. The file is read in this browser and isn&apos;t uploaded. Only its text is sent to the AI to sort it
          into sections, and nothing is rewritten.
        </p>
      </div>

      {/* Not while the consent dialog is open: nothing is being sent then. */}
      {(state.phase === "reading" || (state.phase === "structuring" && ai.running)) && (
        <ProgressList steps={STEPS} current={state.phase === "reading" ? 0 : 1} />
      )}
      {ai.gate}

      {state.phase === "failed" && (
        <div className="flex flex-col gap-4">
          {ai.error && !state.code ? (
            <AiErrorNotice error={ai.error} secondsLeft={wait} />
          ) : (
            // A failure always says what happened, even an unexpected one.
            <div role="alert" className="flex items-start gap-2 rounded-panel border border-danger/30 bg-danger-soft p-4 text-body text-ink">
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
              <p>{PARSE_ERRORS[state.code ?? "unreadable"]}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => input.current?.click()}>Choose another file</Button>
            <Button
              variant="ghost"
              onClick={() => {
                const id = useCvStore.getState().createCv()
                router.push(`/cvs/${id}`)
              }}
            >
              Enter details manually
            </Button>
          </div>
          {state.text?.trim() && <ExtractedText text={state.text} />}
        </div>
      )}
    </div>
  )
}

/** The text that was read from the file, so it can be copied into the editor by hand. */
function ExtractedText({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="extracted-text" className="text-small font-medium text-ink">
          Text read from your file
        </label>
        <Button
          size="compact"
          variant="ghost"
          onClick={async () => {
            await navigator.clipboard.writeText(text)
            toast.success("Text copied")
          }}
        >
          Copy text
        </Button>
      </div>
      <textarea
        id="extracted-text"
        readOnly
        value={text}
        className="min-h-48 w-full rounded-control border border-line-strong bg-surface-sunken px-3 py-2 text-small text-ink"
      />
    </div>
  )
}
