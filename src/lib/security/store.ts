import "server-only"
import { Ratelimit } from "@upstash/ratelimit"
import type { Redis } from "@upstash/redis"
import { getRedis } from "@/lib/redis"
import { CIRCUIT } from "./limits"

// Shared state for every protection layer. Upstash Redis in production so limits hold across
// serverless instances; an in-memory store only for local development and tests (SECURITY.md 3B).

export type LimitResult = { ok: true } | { ok: false; retryAfterSeconds: number }

export interface GuardStore {
  /** Sliding window: at most `max` calls per `windowSeconds` for this bucket and key. */
  limit(bucket: string, key: string, max: number, windowSeconds: number): Promise<LimitResult>
  /** One in-flight request per key. Returns false when the key is already held. */
  acquire(key: string, ttlMs: number): Promise<boolean>
  release(key: string): Promise<void>
  /** Increments and returns today's global AI call count. */
  incrementDaily(day: string): Promise<number>
  recordProviderFailure(): Promise<void>
  circuitOpen(): Promise<boolean>
  getCached<T>(key: string): Promise<T | null>
  setCached(key: string, value: unknown, ttlSeconds: number): Promise<void>
}

/** Thrown when the shared store can't be reached; AI routes fail closed. */
export class StoreUnavailable extends Error {}

const P = "tcv:"

export class UpstashStore implements GuardStore {
  private limiters = new Map<string, Ratelimit>()
  constructor(private redis: Redis) {}

  private async run<T>(op: () => Promise<T>): Promise<T> {
    try {
      return await op()
    } catch {
      throw new StoreUnavailable()
    }
  }

  async limit(bucket: string, key: string, max: number, windowSeconds: number): Promise<LimitResult> {
    const id = `${bucket}:${max}:${windowSeconds}`
    let limiter = this.limiters.get(id)
    if (!limiter) {
      limiter = new Ratelimit({
        redis: this.redis,
        prefix: `${P}rl:${bucket}`,
        limiter: Ratelimit.slidingWindow(max, `${windowSeconds} s`),
        timeout: 2_000,
        enableTelemetry: false,
      })
      this.limiters.set(id, limiter)
    }
    const res = await this.run(() => limiter.limit(key))
    // The SDK lets requests through when Redis times out; for cost protection we fail closed instead.
    if (res.reason === "timeout") throw new StoreUnavailable()
    return res.success ? { ok: true } : { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((res.reset - Date.now()) / 1000)) }
  }

  async acquire(key: string, ttlMs: number) {
    return (await this.run(() => this.redis.set(`${P}lock:${key}`, 1, { nx: true, px: ttlMs }))) === "OK"
  }

  async release(key: string) {
    await this.run(() => this.redis.del(`${P}lock:${key}`))
  }

  async incrementDaily(day: string) {
    const k = `${P}daily:${day}`
    const [count] = await this.run(() => this.redis.pipeline().incr(k).expire(k, 2 * 86_400).exec<[number, number]>())
    return count
  }

  async recordProviderFailure() {
    const k = `${P}cb:failures`
    const [failures] = await this.run(() => this.redis.pipeline().incr(k).expire(k, CIRCUIT.windowSeconds).exec<[number, number]>())
    if (failures >= CIRCUIT.failures) await this.run(() => this.redis.set(`${P}cb:open`, 1, { ex: CIRCUIT.openSeconds }))
  }

  async circuitOpen() {
    return (await this.run(() => this.redis.exists(`${P}cb:open`))) === 1
  }

  async getCached<T>(key: string) {
    return this.run(() => this.redis.get<T>(`${P}cache:${key}`))
  }

  async setCached(key: string, value: unknown, ttlSeconds: number) {
    await this.run(() => this.redis.set(`${P}cache:${key}`, value, { ex: ttlSeconds }))
  }
}

/** State behind MemoryStore. Two MemoryStores sharing one state behave like two instances sharing Redis. */
export type MemoryState = { hits: Map<string, number[]>; values: Map<string, { value: unknown; expiresAt: number }> }
export const memoryState = (): MemoryState => ({ hits: new Map(), values: new Map() })

export class MemoryStore implements GuardStore {
  constructor(
    private state: MemoryState = memoryState(),
    private now: () => number = Date.now
  ) {}

  private get(key: string) {
    const entry = this.state.values.get(key)
    if (!entry || entry.expiresAt <= this.now()) {
      this.state.values.delete(key)
      return undefined
    }
    return entry.value
  }
  private set(key: string, value: unknown, ttlMs: number) {
    this.state.values.set(key, { value, expiresAt: this.now() + ttlMs })
  }

  async limit(bucket: string, key: string, max: number, windowSeconds: number): Promise<LimitResult> {
    const id = `${bucket}:${key}`
    const now = this.now()
    const recent = (this.state.hits.get(id) ?? []).filter((t) => t > now - windowSeconds * 1000)
    if (recent.length >= max) {
      this.state.hits.set(id, recent)
      return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((recent[0] + windowSeconds * 1000 - now) / 1000)) }
    }
    this.state.hits.set(id, [...recent, now])
    return { ok: true }
  }

  async acquire(key: string, ttlMs: number) {
    if (this.get(`lock:${key}`)) return false
    this.set(`lock:${key}`, 1, ttlMs)
    return true
  }

  async release(key: string) {
    this.state.values.delete(`lock:${key}`)
  }

  async incrementDaily(day: string) {
    const count = ((this.get(`daily:${day}`) as number | undefined) ?? 0) + 1
    this.set(`daily:${day}`, count, 2 * 86_400_000)
    return count
  }

  async recordProviderFailure() {
    const failures = ((this.get("cb:failures") as number | undefined) ?? 0) + 1
    this.set("cb:failures", failures, CIRCUIT.windowSeconds * 1000)
    if (failures >= CIRCUIT.failures) this.set("cb:open", 1, CIRCUIT.openSeconds * 1000)
  }

  async circuitOpen() {
    return this.get("cb:open") !== undefined
  }

  async getCached<T>(key: string) {
    return (this.get(`cache:${key}`) as T | undefined) ?? null
  }

  async setCached(key: string, value: unknown, ttlSeconds: number) {
    this.set(`cache:${key}`, value, ttlSeconds * 1000)
  }
}

let defaultStore: GuardStore | undefined

export function getStore(): GuardStore {
  if (defaultStore) return defaultStore
  const redis = getRedis()
  if (redis) return (defaultStore = new UpstashStore(redis))
  // In-memory limits are per instance, so production must use Redis (SECURITY.md 3B).
  if (process.env.NODE_ENV === "production") throw new StoreUnavailable()
  return (defaultStore = new MemoryStore())
}
