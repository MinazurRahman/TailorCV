"use client"

import { useRef, useState } from "react"
import { AiConsentDialog } from "@/components/security/ai-consent-dialog"
import { useAiProvider } from "@/components/security/client-config"
import { TurnstileCheck } from "@/components/security/turnstile-check"
import { postJson, type ApiFailure } from "@/lib/ai/client"
import { hasConsent, saveConsent } from "@/lib/consent"

/**
 * Calls an AI route. Before the first call, the consent dialog explains what is sent and to whom;
 * nothing is sent unless the person agrees. If the server asks for the bot check (no AI-session
 * cookie yet, or it expired), the Turnstile check appears where `gate` is rendered, and the request
 * is retried once it passes. Render `gate` once per screen.
 */
export function useAiCall() {
  const provider = useAiProvider()
  const [running, setRunning] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [asking, setAsking] = useState(false)
  const decide = useRef<(agreed: boolean) => void>(() => {})
  const cancelled = useRef(false)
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
    cancelled.current = false
    if (!hasConsent(provider)) {
      setAsking(true)
      const agreed = await new Promise<boolean>((resolve) => (decide.current = resolve))
      setAsking(false)
      if (!agreed) {
        cancelled.current = true
        return null
      }
    }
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

  const gate = (
    <>
      <AiConsentDialog
        open={asking}
        onDecide={(agreed, remember) => {
          if (agreed) saveConsent(provider, remember)
          decide.current(agreed)
        }}
      />
      {verifying && (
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
      )}
    </>
  )

  /** True when the last call stopped because the person declined the consent dialog. */
  const wasCancelled = () => cancelled.current

  return { call, running, error, retryAt, gate, wasCancelled }
}
