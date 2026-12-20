import { describe, expect, it } from "vitest"
import { fullCv } from "@/test/fixtures"
import { coachBullet, repeatedOpenings } from "./coach"

const ids = (text: string, repeats?: Map<string, number>) => coachBullet(text, repeats).map((t) => t.id)

describe("coachBullet", () => {
  it("has nothing to say about a strong, specific bullet", () => {
    expect(ids("Rebuilt the checkout flow, cutting drop-off from 18% to 11%")).toEqual([])
  })

  it("flags weak openings, pronouns and filler", () => {
    expect(ids("Responsible for the 3 weekly reports")).toEqual(["opening"])
    expect(ids("I ran 12 user interviews for my team")).toEqual(["pronoun"])
    expect(ids("Handled various tasks for 4 clients")).toEqual(["filler"])
  })

  it("never suggests a verb that raises seniority", () => {
    const text = coachBullet("Worked on the onboarding redesign").map((t) => t.text).join(" ")
    expect(text).not.toMatch(/\b(Led|Managed|Owned|Spearheaded|Directed)\b/)
  })

  it("flags length and asks for a number only on bullets with room for one", () => {
    expect(ids("A".repeat(10) + " word".repeat(50))).toContain("long")
    expect(ids("Ran interviews")).toEqual(["short"])
    expect(ids("Ran weekly user research sessions")).toEqual(["number"])
  })

  it("flags an opening verb used by three or more bullets in the CV", () => {
    const cv = fullCv()
    cv.experience[0].bullets = ["Developed A for 2 teams", "Developed B for 3 teams", "Developed C for 4 teams"].map((text, i) => ({ id: `b${i}`, text }))
    const repeats = repeatedOpenings(cv)
    expect(repeats.get("developed")).toBe(3)
    expect(coachBullet("Developed A for 2 teams", repeats)[0]).toMatchObject({ id: "repeat", text: expect.stringContaining('3 bullets start with "Developed"') })
  })

  it("ignores empty bullets", () => {
    expect(coachBullet("   ")).toEqual([])
  })
})
