import "server-only"
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"
import { z } from "zod"
import { serverEnv } from "@/lib/env"
import { AI_SESSION_TTL_SECONDS } from "./limits"

// Signed AI-session cookie (SECURITY.md 3 layer C and 4.5). Issued only after Turnstile passes.
// Carries an anonymous random id used as the second rate-limit key alongside the IP.

export const SESSION_COOKIE = "tcv_ai_session"

const payloadSchema = z.strictObject({ sid: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/), exp: z.number().int() })
export type AiSession = z.infer<typeof payloadSchema>

const sign = (data: string, secret: string) => createHmac("sha256", secret).update(data).digest("base64url")

export function createSessionValue(sid = randomBytes(16).toString("base64url"), now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ sid, exp: Math.floor(now / 1000) + AI_SESSION_TTL_SECONDS })).toString("base64url")
  return `${payload}.${sign(payload, serverEnv().SESSION_SECRET)}`
}

/** Returns the session when the signature matches the current or previous secret. Expired sessions return with `expired`. */
export function readSessionValue(value: string | undefined, now = Date.now()): (AiSession & { expired: boolean }) | null {
  if (!value) return null
  const [payload, signature, extra] = value.split(".")
  if (!payload || !signature || extra !== undefined) return null
  const env = serverEnv()
  const secrets = [env.SESSION_SECRET, env.SESSION_SECRET_PREVIOUS].filter((s): s is string => !!s)
  const given = Buffer.from(signature)
  const valid = secrets.some((secret) => {
    const expected = Buffer.from(sign(payload, secret))
    return expected.length === given.length && timingSafeEqual(expected, given)
  })
  if (!valid) return null
  try {
    const parsed = payloadSchema.safeParse(JSON.parse(Buffer.from(payload, "base64url").toString("utf8")))
    if (!parsed.success) return null
    return { ...parsed.data, expired: parsed.data.exp * 1000 <= now }
  } catch {
    return null
  }
}

export function sessionCookieHeader(value: string): string {
  const secure = serverEnv().NODE_ENV === "production" ? "; Secure" : ""
  return `${SESSION_COOKIE}=${value}; Path=/api; Max-Age=${AI_SESSION_TTL_SECONDS}; HttpOnly; SameSite=Strict${secure}`
}

export function readCookie(request: Request, name: string): string | undefined {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=")
    if (k === name) return v.join("=")
  }
  return undefined
}
