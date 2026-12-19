import { describe, expect, it } from "vitest"
import { fullCv } from "@/test/fixtures"
import { roleLabel } from "@/lib/ai/schemas"
import { diffWords } from "./diff"
import { jobKeywords, matchCv, normalizeTokens } from "./score"

const job = (requiredSkills: string[], preferredSkills: string[] = [], keywords: string[] = []) => ({ requiredSkills, preferredSkills, keywords })

describe("normalizeTokens", () => {
  it("lowercases, strips punctuation, stems and maps synonyms", () => {
    expect(normalizeTokens("Designing JS apps, Node.js & ML!")).toEqual(["design", "javascript", "app", "nodejs", "machine", "learning"])
    expect(normalizeTokens("designs designed design prototypes prototype process processes")).toEqual([
      "design", "design", "design", "prototyp", "prototyp", "process", "process",
    ])
    expect(normalizeTokens("C++ and C#")).toEqual(["c++", "and", "c#"])
  })
})

describe("matchCv", () => {
  const cv = fullCv() // Figma, Prototyping, "user research", Leeds...

  it("weights required keywords twice as much as preferred ones", () => {
    // matched: Figma (required, 2) + Prototyping (preferred, 1); missing: SQL (required, 2) → 3 / 5
    const result = matchCv(cv, job(["Figma", "SQL"], ["Prototyping"]))
    expect(result.score).toBe(60)
    expect(result.matched.map((k) => k.term)).toEqual(["Figma", "Prototyping"])
    expect(result.missing).toEqual([{ term: "SQL", required: true }])
  })

  it("matches phrases, plurals and synonyms", () => {
    const withJs = fullCv()
    withJs.experience[0].bullets[0].text = "Built prototypes in JavaScript"
    expect(matchCv(withJs, job(["User research", "prototype", "JS"])).score).toBe(100)
  })

  it("does not match a phrase whose words appear apart", () => {
    expect(matchCv(cv, job(["research user"])).score).toBe(0)
  })

  it("falls back to keywords, and returns null for a job with no keywords", () => {
    expect(matchCv(cv, job([], [], ["Figma"])).score).toBe(100)
    expect(matchCv(cv, job([])).score).toBeNull()
  })

  it("ignores duplicate keywords that normalize the same way", () => {
    expect(jobKeywords(job(["JavaScript", "JS", "javascript "]))).toHaveLength(1)
  })
})

describe("roleLabel", () => {
  it("adds the company unless the title already names it", () => {
    expect(roleLabel("Product designer", "Northwind")).toBe("Product designer at Northwind")
    expect(roleLabel("Senior Product Designer, Northwind Health", "Northwind Health")).toBe("Senior Product Designer, Northwind Health")
    expect(roleLabel("Designer")).toBe("Designer")
  })
})

describe("diffWords", () => {
  it("marks removed and added words and reassembles both texts", () => {
    const parts = diffWords("Made designs for the app", "Created designs for the mobile app")
    expect(parts).toEqual([
      { text: "Made ", type: "removed" },
      { text: "Created ", type: "added" },
      { text: "designs for the ", type: "same" },
      { text: "mobile ", type: "added" },
      { text: "app", type: "same" },
    ])
    const join = (types: string[]) => parts.filter((p) => types.includes(p.type)).map((p) => p.text).join("")
    expect(join(["same", "removed"])).toBe("Made designs for the app")
    expect(join(["same", "added"])).toBe("Created designs for the mobile app")
  })

  it("keeps a word matched when punctuation is added after it", () => {
    expect(diffWords("Built a library for the team", "Built a library for the team, improving team speed")).toEqual([
      { text: "Built a library for the team", type: "same" },
      { text: ", improving team speed", type: "added" },
    ])
  })
})
