import "server-only"
import { serverEnv } from "@/lib/env"

export type TurnstileVerifier = (token: string, remoteIp?: string) => Promise<boolean>

/** Server-side check of a Turnstile token (SECURITY.md 3 layer C). Tests pass their own verifier. */
export const verifyTurnstile: TurnstileVerifier = async (token, remoteIp) => {
  const body = new URLSearchParams({ secret: serverEnv().TURNSTILE_SECRET_KEY, response: token })
  if (remoteIp) body.set("remoteip", remoteIp)
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5_000),
    })
    if (!res.ok) return false
    const data = (await res.json()) as { success?: unknown }
    return data.success === true
  } catch {
    return false
  }
}
