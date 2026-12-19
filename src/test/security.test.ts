import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { findSecrets } from "../../scripts/check-secrets.mjs"

const root = join(__dirname, "..", "..")

describe("secret scanner", () => {
  it.each([
    ["Google API key", `const k = "AIza${"x".repeat(35)}"`],
    ["Google API key", `GEMINI_API_KEY=AQ.${"Fake0Key1".repeat(5)}`],
    ["Groq API key", `gsk_${"a1".repeat(15)}`],
    ["OpenRouter API key", `sk-or-v1-${"ab".repeat(20)}`],
  ])("finds a %s", (kind, text) => {
    expect(findSecrets(text)).toContain(kind)
  })

  it("finds the literal value of a local env secret", () => {
    expect(findSecrets("bundle...supersecretvalue123...", [["MY_SECRET", "supersecretvalue123"]])).toEqual(["value of MY_SECRET"])
  })

  it("does not flag ordinary code or CV text", () => {
    expect(findSecrets('import { Button } from "@/components/ui/button"\nLed the onboarding redesign')).toEqual([])
  })
})

describe("repository hygiene", () => {
  it("ignores env files except the example", () => {
    const lines = readFileSync(join(root, ".gitignore"), "utf8").split(/\r?\n/)
    expect(lines).toContain(".env*")
    expect(lines).toContain("!.env.example")
    const ignored = (p: string) => {
      try {
        execFileSync("git", ["check-ignore", "-q", p], { cwd: root })
        return true
      } catch {
        return false
      }
    }
    expect(ignored(".env.local")).toBe(true)
    expect(ignored(".env.production.local")).toBe(true)
    expect(ignored(".env.example")).toBe(false)
  })

  it("blocks dependency install scripts", () => {
    expect(readFileSync(join(root, ".npmrc"), "utf8")).toMatch(/^ignore-scripts=true$/m)
  })

  it("has no NEXT_PUBLIC_ variable that looks like a secret", () => {
    const example = readFileSync(join(root, ".env.example"), "utf8")
    // Site keys are public by design; anything else that sounds secret must not be public.
    const publicNames = example.match(/^NEXT_PUBLIC_[A-Z_]+/gm) ?? []
    expect(publicNames.filter((n) => /(SECRET|TOKEN|PASSWORD|(?<!SITE_)KEY)/.test(n))).toEqual([])
  })
})
