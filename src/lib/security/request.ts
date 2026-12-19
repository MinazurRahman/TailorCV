import "server-only"
import { createHmac } from "node:crypto"
import type { z } from "zod"
import { serverEnv } from "@/lib/env"
import { ApiError } from "./errors"

// Layer E request hygiene (SECURITY.md 3): same origin, JSON only, size limit before parsing,
// strict schema. Only POST handlers exist, so Next.js answers other methods with 405.

export function assertSameOrigin(request: Request) {
  const expected = new URL(request.url).origin
  const origin = request.headers.get("origin")
  if (origin ? origin !== expected : request.headers.get("sec-fetch-site") !== "same-origin") throw new ApiError("forbidden_origin")
}

export async function readJson<T>(request: Request, maxBytes: number, schema: z.ZodType<T>): Promise<T> {
  if (!/^application\/json\s*(;|$)/i.test(request.headers.get("content-type") ?? "")) throw new ApiError("unsupported_media_type")
  const declared = Number(request.headers.get("content-length") ?? "0")
  if (declared > maxBytes) throw new ApiError("payload_too_large")

  // Read with a running cap: Content-Length can be absent or wrong.
  const reader = request.body?.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  if (reader) {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxBytes) {
        await reader.cancel()
        throw new ApiError("payload_too_large")
      }
      chunks.push(value)
    }
  }
  let json: unknown
  try {
    json = JSON.parse(Buffer.concat(chunks).toString("utf8"))
  } catch {
    throw new ApiError("invalid_request")
  }
  const parsed = schema.safeParse(json)
  if (!parsed.success) {
    const tooLong = parsed.error.issues.some((i) => i.code === "too_big" && i.origin === "string" && i.path.some((p) => p === "jobText" || p === "text"))
    throw new ApiError(tooLong ? "text_too_long" : "invalid_request")
  }
  return parsed.data
}

/**
 * The client IP. On Vercel, x-real-ip is set by the platform and can't be spoofed by the client;
 * anywhere else every request shares one key, so local limits still work.
 */
export function clientIp(request: Request): string {
  if (!process.env.VERCEL) return "local"
  return request.headers.get("x-real-ip") ?? "unknown"
}

/** Rate-limit keys are stored hashed, so Redis never holds raw IPs or session ids. */
export function hashKey(value: string): string {
  return createHmac("sha256", serverEnv().SESSION_SECRET).update(value).digest("base64url").slice(0, 32)
}
