import type { ApiErrorBody, ErrorCode } from "@/lib/security/errors"

export type ApiFailure = { code: ErrorCode | "network"; message: string; retryAfterSeconds?: number }
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiFailure }

/** POSTs JSON to one of our API routes and returns a typed result. Never throws. */
export async function postJson<T>(path: string, body: unknown, signal?: AbortSignal): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "same-origin",
      signal,
    })
    if (res.ok) return { ok: true, data: (await res.json()) as T }
    const failure = (await res.json().catch(() => null)) as ApiErrorBody | null
    if (failure?.error?.code) return { ok: false, error: failure.error }
    return { ok: false, error: { code: "server_error", message: "Something went wrong on our side. Try again in a minute." } }
  } catch {
    return { ok: false, error: { code: "network", message: "TailorCV couldn't be reached. Check your connection and try again." } }
  }
}
