"use client"

import Script from "next/script"
import { useEffect, useRef, useState } from "react"
import { CircleAlert } from "lucide-react"
import { postJson, type ApiFailure } from "@/lib/ai/client"
import { useNonce } from "./client-config"

// Cloudflare's always-pass test site key, used when no key is configured (local and CI).
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA"

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string
  remove: (id: string) => void
}
declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

/**
 * Bot check before the first AI action (SECURITY.md 3 layer C). Managed mode with
 * "interaction-only" appearance: most people never see it; when Cloudflare needs a click, the
 * widget appears here and is keyboard operable. On success the server sets the AI-session cookie.
 */
export function TurnstileCheck({ onVerified, onError }: { onVerified: () => void; onError: (error: ApiFailure) => void }) {
  const nonce = useNonce()
  const container = useRef<HTMLDivElement>(null)
  const [loaded, setLoaded] = useState(() => typeof window !== "undefined" && !!window.turnstile)
  const [failed, setFailed] = useState(false)
  const callbacks = useRef({ onVerified, onError })
  useEffect(() => {
    callbacks.current = { onVerified, onError }
  })

  useEffect(() => {
    if (!loaded || !container.current || !window.turnstile) return
    const id = window.turnstile.render(container.current, {
      sitekey: SITE_KEY,
      appearance: "interaction-only",
      theme: "auto",
      callback: async (token: string) => {
        const result = await postJson<{ ok: true }>("/api/session", { token })
        if (result.ok) callbacks.current.onVerified()
        else callbacks.current.onError(result.error)
      },
      "error-callback": () => setFailed(true),
    })
    return () => window.turnstile?.remove(id)
  }, [loaded])

  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-2">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        nonce={nonce}
        strategy="afterInteractive"
        onReady={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
      <div ref={container} />
      {failed && (
        <p className="flex items-start gap-1.5 text-small text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          The check couldn&apos;t load. Turn off any content blocker for this site, then reload the page.
        </p>
      )}
    </div>
  )
}
