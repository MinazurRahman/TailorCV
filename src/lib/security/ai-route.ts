import "server-only"
import type { z } from "zod"
import { serverEnv } from "@/lib/env"
import { AiError, generateJson, type ProviderRequest } from "@/lib/ai/provider"
import { deps } from "./deps"
import { ApiError, errorResponse, type ErrorCode } from "./errors"
import { AI_REQUEST_TIMEOUT_MS, IN_FLIGHT_LOCK_MS, LIMITS } from "./limits"
import { logRequest } from "./log"
import { assertSameOrigin, clientIp, hashKey, readJson } from "./request"
import { readCookie, readSessionValue, SESSION_COOKIE } from "./session"
import { StoreUnavailable, type GuardStore } from "./store"

type Generate = <T>(
  request: Omit<ProviderRequest, "signal" | "system"> & { system: (jsonSchema: string) => string; schema: z.ZodType<T> }
) => Promise<T>

export type AiContext = { generate: Generate; store: GuardStore; providerName: string }

type RouteSpec<I> = {
  route: string
  kind: "ai" | "parse"
  maxBytes: number
  input: z.ZodType<I>
  handle: (input: I, ctx: AiContext) => Promise<{ body: unknown; cached?: boolean }>
}

const AI_ERRORS: Record<AiError["code"], ErrorCode> = {
  unavailable: "provider_unavailable",
  rejected: "provider_unavailable",
  timeout: "timeout",
  aborted: "timeout",
  invalid_output: "invalid_output",
}

const secondsUntilUtcMidnight = (now: number) => Math.ceil((Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate() + 1) - now) / 1000)

/**
 * Every AI route runs through here: origin, AI session (Turnstile), body hygiene, kill switch,
 * rate limits on both IP and session, one in-flight request per client, then the handler. Before
 * any provider call: the circuit breaker and the global daily cap. Logs carry no request content.
 */
export async function aiRoute<I>(request: Request, spec: RouteSpec<I>): Promise<Response> {
  const started = performance.now()
  let status = 200
  let code: string | undefined
  let key: string | undefined
  let cached: boolean | undefined
  let providerName: string | undefined
  let store: GuardStore | undefined
  const locks: string[] = []

  try {
    // Checks that need no shared state come first, so a bad request is refused even when the store is down.
    assertSameOrigin(request)
    const session = readSessionValue(readCookie(request, SESSION_COOKIE))
    if (!session || session.expired) throw new ApiError("verification_required")
    const input = await readJson(request, spec.maxBytes, spec.input)
    if (serverEnv().AI_DISABLED === "1") throw new ApiError("ai_disabled")

    // Production without Redis throws here: AI routes fail closed.
    const resolved = deps()
    store = resolved.store
    const { provider } = resolved
    providerName = provider.name

    const keys = [`ip:${hashKey(clientIp(request))}`, `sid:${hashKey(session.sid)}`]
    key = keys[1]
    const windows: [string, number, number][] =
      spec.kind === "ai"
        ? [["ai-minute", LIMITS.aiPerMinute, 60], ["ai-hour", LIMITS.aiPerHour, 3600]]
        : [["parse-hour", LIMITS.parsePerHour, 3600]]
    for (const [bucket, max, seconds] of windows)
      for (const k of keys) {
        const result = await store.limit(bucket, k, max, seconds)
        if (!result.ok) throw new ApiError("rate_limited", result.retryAfterSeconds)
      }

    for (const k of keys) {
      if (!(await store.acquire(k, IN_FLIGHT_LOCK_MS))) throw new ApiError("request_in_progress", 5)
      locks.push(k)
    }

    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(AI_REQUEST_TIMEOUT_MS)])
    const generate: Generate = async (req) => {
      if (await store!.circuitOpen()) throw new ApiError("provider_unavailable", 60)
      if ((await store!.incrementDaily(new Date().toISOString().slice(0, 10))) > LIMITS.aiDailyCap)
        throw new ApiError("capacity_reached", secondsUntilUtcMidnight(Date.now()))
      try {
        return await generateJson(provider, { ...req, signal })
      } catch (error) {
        if (error instanceof AiError && error.code === "unavailable") await store!.recordProviderFailure()
        throw error
      }
    }
    const result = await spec.handle(input, { generate, store, providerName: provider.name })
    cached = result.cached
    return Response.json(result.body, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    const response = toErrorResponse(error)
    status = response.status
    code = ((await response.clone().json()) as { error: { code: string } }).error.code
    return response
  } finally {
    await Promise.all(locks.map((k) => store!.release(k).catch(() => {})))
    logRequest({ route: spec.route, status, durationMs: performance.now() - started, key, code, cached, provider: providerName })
  }
}

export function toErrorResponse(error: unknown): Response {
  if (error instanceof ApiError) return errorResponse(error.code, error.retryAfterSeconds)
  if (error instanceof AiError) return errorResponse(AI_ERRORS[error.code], error.code === "unavailable" ? 60 : undefined)
  if (error instanceof StoreUnavailable) return errorResponse("provider_unavailable", 60)
  return errorResponse("server_error")
}
