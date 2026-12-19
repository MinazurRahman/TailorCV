import { afterEach, describe, expect, it, vi } from "vitest"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe("getRedis", () => {
  it("returns null when Upstash is not configured, so local development falls back to memory", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "")
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "")
    const { getRedis } = await import("./redis")
    expect(getRedis()).toBeNull()
  })

  it("creates one shared client when both variables are set", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io")
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token")
    const { getRedis } = await import("./redis")
    const first = getRedis()
    expect(first).not.toBeNull()
    expect(getRedis()).toBe(first)
  })
})
