import { beforeEach, describe, expect, it, vi } from "vitest"
import { clearConsent, CONSENT_KEY, hasConsent, saveConsent } from "./consent"

const memory = () => {
  const map = new Map<string, string>()
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) }
}

beforeEach(() => {
  vi.stubGlobal("localStorage", memory())
  vi.stubGlobal("sessionStorage", memory())
})

describe("AI consent", () => {
  it("is remembered in this browser when the person ticks Don't show again", () => {
    expect(hasConsent("groq")).toBe(false)
    saveConsent("groq", true)
    expect(localStorage.getItem(CONSENT_KEY)).toBe("v1:groq")
    expect(hasConsent("groq")).toBe(true)
  })

  it("otherwise lasts for this session only", () => {
    saveConsent("groq", false)
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull()
    expect(hasConsent("groq")).toBe(true)
  })

  it("is asked again when the provider changes", () => {
    saveConsent("groq", true)
    expect(hasConsent("openrouter")).toBe(false)
  })

  it("can be withdrawn", () => {
    saveConsent("groq", true)
    clearConsent()
    expect(hasConsent("groq")).toBe(false)
  })

  it("treats blocked storage as no consent instead of crashing", () => {
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("blocked") }, setItem: () => { throw new Error("blocked") } })
    expect(hasConsent("groq")).toBe(false)
    expect(() => saveConsent("groq", true)).not.toThrow()
  })
})
