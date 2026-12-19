"use client"

import { useRef, useState } from "react"
import { TurnstileCheck } from "@/components/security/turnstile-check"
import { postJson, type ApiFailure } from "@/lib/ai/client"

/**
 * Calls an AI route. If the server asks for the bot check (no AI-session cookie yet, or it expired),
 * the Turnstile check appears where `gate` is rendered, and the request is retried once it passes.
 */
export function useAiCall() {
  const [running, setRunning] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setErrorState] = useState<ApiFailure | null>(null)
  /** When a rate-limited request may be retried (from Retry-After), as a timestamp. */
  const [retryAt, setRetryAt] = useState<number | null>(null)
  const resume = useRef<(ok: boolean) => void>(() => {})
  const setError = (e: ApiFailure | null) => {
    setErrorState(e)
    setRetryAt(e?.retryAfterSeconds ? Date.now() + e.retryAfterSeconds * 1000 : null)
  }

  async function call<T>(path: string, body: unknown): Promise<T | null> {
    setError(null)
    setRunning(true)
    try {
      let result = await postJson<T>(path, body)
      if (!result.ok && result.error.code === "verification_required") {
        setVerifying(true)
        const passed = await new Promise<boolean>((resolve) => (resume.current = resolve))
        setVerifying(false)
        if (!passed) return null
        result = await postJson<T>(path, body)
      }
      if (!result.ok) {
        setError(result.error)
        return null
      }
      return result.data
    } finally {
      setRunning(false)
    }
  }

  const gate = verifying ? (
    <div className="flex flex-col gap-2 rounded-panel border border-line bg-surface p-4">
      <p className="text-body text-ink">Checking that you&apos;re a person. This usually takes a moment.</p>
      <TurnstileCheck
        onVerified={() => resume.current(true)}
        onError={(e) => {
          setError(e)
          resume.current(false)
        }}
      />
    </div>
  ) : null

  return { call, running, error, retryAt, gate }
}
