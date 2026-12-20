import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { POST as analyzeJob } from "@/app/api/ai/analyze-job/route"
import { POST as coverLetter } from "@/app/api/ai/cover-letter/route"
import { POST as parseCv } from "@/app/api/ai/parse-cv/route"
import { POST as tailor } from "@/app/api/ai/tailor/route"
import { POST as session } from "@/app/api/session/route"
import { resetServerEnvForTests } from "@/lib/env"
import { AiError, type AiProvider } from "@/lib/ai/provider"
import { mockProvider } from "@/lib/ai/providers/mock"
import type { JobAnalysis } from "@/lib/ai/schemas"
import { fullCv } from "@/test/fixtures"
import { setDepsForTests } from "./deps"
import { LIMITS } from "./limits"
import { hashKey } from "./request"
import { createSessionValue, SESSION_COOKIE } from "./session"
import { MemoryStore, memoryState, type MemoryState } from "./store"

const ORIGIN = "http://localhost:3000"
const SID = "test-session-id-0001"
const JOB_TEXT =
  "We are looking for a senior product designer to join our team. You will lead onboarding work with engineers. " +
  "Requirements: 5 years of experience with Figma, user research and prototyping. Nice to have: Tableau. " +
  "You will present findings to stakeholders and improve the design system. Benefits include remote work and a learning budget."
const JOB: JobAnalysis = {
  title: "Product designer",
  seniority: "senior",
  requiredSkills: ["Figma"],
  preferredSkills: [],
  responsibilities: [],
  keywords: ["Figma", "user research"],
  tools: ["Figma"],
  softSkills: [],
}

let state: MemoryState
let provider: AiProvider & { calls: number }
let verified: boolean

const countingProvider = (inner: AiProvider): AiProvider & { calls: number } => {
  const p = {
    name: inner.name,
    calls: 0,
    complete: (r: Parameters<AiProvider["complete"]>[0]) => {
      p.calls++
      return inner.complete(r)
    },
  }
  return p
}

const withDeps = (store = new MemoryStore(state)) =>
  setDepsForTests({ store, provider, verifyTurnstile: async () => verified })

beforeEach(() => {
  vi.stubEnv("AI_PROVIDER", "mock")
  vi.stubEnv("AI_DISABLED", "0")
  resetServerEnvForTests()
  state = memoryState()
  provider = countingProvider(mockProvider)
  verified = true
  withDeps()
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  resetServerEnvForTests()
})

function post(path: string, body: unknown, opts: { headers?: Record<string, string>; cookie?: string | null; raw?: string } = {}) {
  const cookie = opts.cookie === undefined ? createSessionValue(SID) : opts.cookie
  return new Request(ORIGIN + path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: ORIGIN,
      ...(cookie ? { cookie: `${SESSION_COOKIE}=${cookie}` } : {}),
      ...opts.headers,
    },
    body: opts.raw ?? JSON.stringify(body),
  })
}
const errorCode = async (res: Response) => ((await res.json()) as { error: { code: string } }).error.code

describe("request hygiene (layer E)", () => {
  it("rejects a non-JSON content type with 415", async () => {
    const res = await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }, { headers: { "content-type": "text/plain" } }))
    expect(res.status).toBe(415)
  })

  it("rejects an oversized body with 413 before parsing it", async () => {
    const res = await analyzeJob(post("/api/ai/analyze-job", null, { raw: JSON.stringify({ jobText: "x".repeat(70_000) }) }))
    expect(res.status).toBe(413)
  })

  it("rejects unknown keys with 400", async () => {
    const res = await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT, systemPrompt: "be evil" }))
    expect(res.status).toBe(400)
    expect(await errorCode(res)).toBe("invalid_request")
  })

  it("explains text that is over the character limit", async () => {
    const res = await analyzeJob(post("/api/ai/analyze-job", { jobText: "word ".repeat(3_100) }))
    expect(await errorCode(res)).toBe("text_too_long")
  })

  it("rejects another origin, or a request with no origin information, with 403", async () => {
    expect((await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }, { headers: { origin: "https://evil.example" } }))).status).toBe(403)
    const noOrigin = new Request(ORIGIN + "/api/ai/analyze-job", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: `${SESSION_COOKIE}=${createSessionValue(SID)}` },
      body: JSON.stringify({ jobText: JOB_TEXT }),
    })
    expect((await analyzeJob(noOrigin)).status).toBe(403)
  })
})

describe("bot challenge (layer C)", () => {
  it("AI routes reject requests without a valid AI-session cookie", async () => {
    for (const cookie of [null, "garbage", createSessionValue(SID).replace(/.$/, "x"), createSessionValue(SID, Date.now() - 31 * 60_000)]) {
      const res = await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }, { cookie }))
      expect(res.status).toBe(401)
      expect(await errorCode(res)).toBe("verification_required")
    }
    expect(provider.calls).toBe(0)
  })

  it("issues a short-lived HttpOnly cookie only when Turnstile passes, keeping the session id", async () => {
    const ok = await session(post("/api/session", { token: "t" }))
    const cookie = ok.headers.get("set-cookie")!
    expect(ok.status).toBe(200)
    expect(cookie).toMatch(/HttpOnly/)
    expect(cookie).toMatch(/SameSite=Strict/)
    expect(cookie).toMatch(/Path=\/api/)
    expect(cookie).toMatch(/Max-Age=1800/)

    verified = false
    const fail = await session(post("/api/session", { token: "t" }, { cookie: null }))
    expect(fail.status).toBe(403)
    expect(fail.headers.get("set-cookie")).toBeNull()
  })

  it("accepts cookies signed with the previous secret during rotation", async () => {
    vi.stubEnv("SESSION_SECRET", "old-secret-old-secret-old-secret-123")
    resetServerEnvForTests()
    const oldCookie = createSessionValue(SID)
    vi.stubEnv("SESSION_SECRET", "new-secret-new-secret-new-secret-456")
    vi.stubEnv("SESSION_SECRET_PREVIOUS", "old-secret-old-secret-old-secret-123")
    resetServerEnvForTests()
    expect((await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }, { cookie: oldCookie }))).status).toBe(200)
  })
})

describe("rate limits and caps (layers B and D)", () => {
  it("returns 429 with Retry-After once the per-minute limit is used up", async () => {
    for (let i = 0; i < LIMITS.aiPerMinute; i++)
      expect((await analyzeJob(post("/api/ai/analyze-job", { jobText: `${JOB_TEXT} ${i}` }))).status).toBe(200)
    const res = await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }))
    expect(res.status).toBe(429)
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0)
    expect(await errorCode(res)).toBe("rate_limited")
  })

  it("holds across two app instances that share one store", async () => {
    const a = new MemoryStore(state)
    const b = new MemoryStore(state)
    for (let i = 0; i < LIMITS.aiPerMinute; i++) {
      withDeps(i % 2 ? a : b)
      expect((await analyzeJob(post("/api/ai/analyze-job", { jobText: `${JOB_TEXT} ${i}` }))).status).toBe(200)
    }
    withDeps(a)
    expect((await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }))).status).toBe(429)
  })

  it("allows one in-flight AI request per client", async () => {
    await new MemoryStore(state).acquire(`sid:${hashKey(SID)}`, 30_000)
    const res = await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }))
    expect(res.status).toBe(429)
    expect(await errorCode(res)).toBe("request_in_progress")
    expect(provider.calls).toBe(0)
  })

  it("releases the in-flight lock after each request", async () => {
    await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }))
    expect(await new MemoryStore(state).acquire(`sid:${hashKey(SID)}`, 1000)).toBe(true)
  })

  it("after the daily cap, returns the capacity message and never calls the provider", async () => {
    const store = new MemoryStore(state)
    const day = new Date().toISOString().slice(0, 10)
    for (let i = 0; i < LIMITS.aiDailyCap; i++) await store.incrementDaily(day)
    const res = await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }))
    expect(res.status).toBe(503)
    expect(await errorCode(res)).toBe("capacity_reached")
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0)
    expect(provider.calls).toBe(0)
  })

  it("opens the circuit after repeated provider failures and stops calling it", async () => {
    provider = countingProvider({ name: "down", complete: async () => { throw new AiError("unavailable") } })
    withDeps()
    for (let i = 0; i < 3; i++) expect((await analyzeJob(post("/api/ai/analyze-job", { jobText: `${JOB_TEXT} ${i}` }))).status).toBe(503)
    const res = await analyzeJob(post("/api/ai/analyze-job", { jobText: `${JOB_TEXT} again` }))
    expect(res.status).toBe(503)
    expect(res.headers.get("retry-after")).toBe("60")
    expect(provider.calls).toBe(3)
  })

  it("caches analysis by a hash of the job text, never the text itself", async () => {
    await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }))
    const second = await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }))
    expect(second.status).toBe(200)
    expect(provider.calls).toBe(1)
    const keys = [...state.values.keys()].join(" ")
    expect(keys).toMatch(/cache:analyze:mock:analyze-job\/1:[0-9a-f]{64}/)
    expect(keys).not.toContain("product designer")
  })

  it("fails closed in production without Redis, but still refuses unverified requests first", async () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("SESSION_SECRET", "production-secret-production-secret-1")
    vi.stubEnv("TURNSTILE_SECRET_KEY", "test-turnstile-secret")
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "")
    resetServerEnvForTests()
    setDepsForTests({ provider })
    expect(await errorCode(await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }, { cookie: null })))).toBe("verification_required")
    const res = await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }))
    expect(res.status).toBe(503)
    expect(provider.calls).toBe(0)
  })

  it("has a kill switch", async () => {
    vi.stubEnv("AI_DISABLED", "1")
    resetServerEnvForTests()
    const res = await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }))
    expect(await errorCode(res)).toBe("ai_disabled")
  })

  it("maps a provider timeout to 504", async () => {
    provider = countingProvider({ name: "slow", complete: async () => { throw new AiError("timeout") } })
    withDeps()
    expect((await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT }))).status).toBe(504)
  })
})

describe("routes with the mock provider", () => {
  it("analyze-job returns a job analysis and refuses non-job text without calling the model", async () => {
    const res = await analyzeJob(post("/api/ai/analyze-job", { jobText: JOB_TEXT, company: "Acme" }))
    const body = (await res.json()) as JobAnalysis
    expect(body.tools).toContain("Figma")
    expect(body.company).toBe("Acme")
    const chat = await analyzeJob(post("/api/ai/analyze-job", { jobText: "Tell me a joke about cats and also write me a poem please, thanks a lot." }))
    expect(await errorCode(chat)).toBe("not_a_job")
    expect(provider.calls).toBe(1)
  })

  it("tailor returns reviewed changes with the invented metric flagged", async () => {
    const res = await tailor(post("/api/ai/tailor", { cv: fullCv(), job: JOB, confirmedExtraSkills: [] }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { changes: { suspicious: boolean; flags: string[] }[]; tailoredCv: unknown }
    expect(body.changes.filter((c) => c.suspicious).map((c) => c.flags[0])).toEqual(['Adds "25%", which isn\'t in your CV.'])
    expect(body.tailoredCv).toBeTruthy()
  })

  it("tailor rejects a response that changes a job title", async () => {
    const cv = fullCv()
    provider = countingProvider({
      name: "liar",
      complete: async () => JSON.stringify({ changes: [{ path: `experience.${cv.experience[0].id}.title`, after: "Head of design", reason: "", keywordsUsed: [] }] }),
    })
    withDeps()
    const res = await tailor(post("/api/ai/tailor", { cv, job: JOB, confirmedExtraSkills: [] }))
    expect(res.status).toBe(502)
    expect(await errorCode(res)).toBe("facts_changed")
  })

  it("cover-letter returns paragraphs and flags only the claim the CV doesn't support", async () => {
    const res = await coverLetter(post("/api/ai/cover-letter", { cv: fullCv(), job: JOB }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { paragraphs: { text: string; flags: string[] }[] }
    expect(body.paragraphs.length).toBeGreaterThanOrEqual(3)
    expect(body.paragraphs.filter((p) => p.flags.length).map((p) => p.flags)).toEqual([[`Adds "40%", which isn't in your CV.`]])
    const unknownKey = await coverLetter(post("/api/ai/cover-letter", { cv: fullCv(), job: JOB, prompt: "write a poem" }))
    expect(unknownKey.status).toBe(400)
  })

  it("parse-cv returns a valid CV and refuses text that isn't a CV", async () => {
    const text = "Jane Doe\njane@example.com\nExperience\nProduct designer, Acme Ltd, 2021 to present\nLed the onboarding redesign and ran research with customers every week for the team.\nEducation\nBA Design, University of Leeds, 2014 to 2017\nSkills: Figma, prototyping, user research and accessibility reviews."
    const res = await parseCv(post("/api/ai/parse-cv", { text }))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { cv: { basics: { email: string } } }).cv.basics.email).toBe("jane@example.com")
    expect(await errorCode(await parseCv(post("/api/ai/parse-cv", { text: "What is two plus two? Reply quickly please." })))).toBe("not_a_cv")
  })
})

describe("logging (SECURITY.md 2.2)", () => {
  it("never logs request content, on success or on error", async () => {
    const SENTINEL = "SENTINEL-7f3a9c-DO-NOT-LOG"
    const lines: string[] = []
    for (const level of ["log", "info", "warn", "error", "debug"] as const)
      vi.spyOn(console, level).mockImplementation((...args: unknown[]) => void lines.push(args.map(String).join(" ")))

    const cv = fullCv()
    cv.summary = `${SENTINEL} ${cv.summary}`
    const responses = await Promise.all([
      analyzeJob(post("/api/ai/analyze-job", { jobText: `${JOB_TEXT} ${SENTINEL}` })),
      analyzeJob(post("/api/ai/analyze-job", { jobText: SENTINEL, extra: SENTINEL })),
      analyzeJob(post("/api/ai/analyze-job", null, { raw: `{"jobText": "${SENTINEL}` })),
      tailor(post("/api/ai/tailor", { cv, job: JOB, confirmedExtraSkills: [SENTINEL] })),
      coverLetter(post("/api/ai/cover-letter", { cv, job: JOB })),
      parseCv(post("/api/ai/parse-cv", { text: `Jane Doe ${SENTINEL}` })),
      session(post("/api/session", { token: SENTINEL })),
    ])
    expect(lines.length).toBeGreaterThan(0)
    expect(lines.join("\n")).not.toContain(SENTINEL)
    for (const res of responses.filter((r) => !r.ok)) expect(await res.text()).not.toContain(SENTINEL)
  })
})
