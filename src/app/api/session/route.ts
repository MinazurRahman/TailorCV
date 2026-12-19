import { sessionInputSchema } from "@/lib/ai/schemas"
import { toErrorResponse } from "@/lib/security/ai-route"
import { deps } from "@/lib/security/deps"
import { ApiError } from "@/lib/security/errors"
import { AI_SESSION_TTL_SECONDS, BODY_LIMIT_BYTES, LIMITS } from "@/lib/security/limits"
import { logRequest } from "@/lib/security/log"
import { assertSameOrigin, clientIp, hashKey, readJson } from "@/lib/security/request"
import { createSessionValue, readCookie, readSessionValue, SESSION_COOKIE, sessionCookieHeader } from "@/lib/security/session"

/**
 * Exchanges a Turnstile token for a short-lived signed AI-session cookie (SECURITY.md 3 layer C).
 * The anonymous session id is kept across renewals so the per-session limits keep counting.
 */
export async function POST(request: Request) {
  const started = performance.now()
  let status = 200
  let code: string | undefined
  try {
    assertSameOrigin(request)
    const { token } = await readJson(request, BODY_LIMIT_BYTES.session, sessionInputSchema)
    const { store, verifyTurnstile } = deps()
    const ip = clientIp(request)
    const limit = await store.limit("session-minute", `ip:${hashKey(ip)}`, LIMITS.sessionPerMinute, 60)
    if (!limit.ok) throw new ApiError("rate_limited", limit.retryAfterSeconds)
    if (!(await verifyTurnstile(token, ip === "local" ? undefined : ip))) throw new ApiError("verification_failed")

    const previous = readSessionValue(readCookie(request, SESSION_COOKIE))
    return Response.json(
      { ok: true, expiresInSeconds: AI_SESSION_TTL_SECONDS },
      { headers: { "Set-Cookie": sessionCookieHeader(createSessionValue(previous?.sid)), "Cache-Control": "no-store" } }
    )
  } catch (error) {
    const response = toErrorResponse(error)
    status = response.status
    code = error instanceof ApiError ? error.code : "error"
    return response
  } finally {
    logRequest({ route: "session", status, durationMs: performance.now() - started, code })
  }
}
