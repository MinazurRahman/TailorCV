import "server-only"
import { Redis } from "@upstash/redis"

// Upstash Redis over HTTP, shared by rate limiting, the daily AI cap and the analyze-job cache (Phase 4).
// One client per server instance so warm functions reuse the connection (keep-alive).
// Returns null when the variables are not set: local development and tests then use the
// in-memory fallbacks, which SECURITY.md allows for local use only.

let client: Redis | null | undefined

export function getRedis(): Redis | null {
  if (client !== undefined) return client
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  client =
    url && token
      ? new Redis({
          url,
          token,
          // Rate-limit checks sit in front of every AI request: fail fast instead of stalling it.
          retry: { retries: 2, backoff: (attempt) => Math.exp(attempt) * 50 },
          signal: () => AbortSignal.timeout(3000),
        })
      : null
  return client
}
