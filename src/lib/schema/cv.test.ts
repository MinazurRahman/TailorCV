import { describe, expect, it } from "vitest"
import {
  compareYearMonth,
  cvIssues,
  cvSchema,
  emptyCv,
  emptyEducation,
  emptyExperience,
  formatDateRange,
  yearMonthSchema,
} from "./cv"

const NOW = "2026-12-19T10:00:00.000Z"

function sampleCv() {
  const cv = emptyCv("Main CV", NOW)
  cv.basics.name = "Jane Doe"
  cv.basics.email = "jane@example.com"
  return cv
}

describe("cvSchema", () => {
  it("accepts a brand-new empty CV (all sections empty)", () => {
    expect(cvSchema.safeParse(emptyCv("x", NOW)).success).toBe(true)
  })

  it("accepts a current job with no end date", () => {
    const cv = sampleCv()
    cv.experience.push({ ...emptyExperience(), title: "Designer", company: "Acme", start: "2021-03", current: true })
    expect(cvSchema.safeParse(cv).success).toBe(true)
  })

  it("accepts a long bullet up to 1000 characters and rejects longer ones", () => {
    const cv = sampleCv()
    cv.experience.push({ ...emptyExperience(), bullets: [{ id: "b1", text: "a".repeat(1000) }] })
    expect(cvSchema.safeParse(cv).success).toBe(true)
    cv.experience[0].bullets[0].text = "a".repeat(1001)
    expect(cvSchema.safeParse(cv).success).toBe(false)
  })

  it("rejects unknown template ids and malformed dates", () => {
    const cv = sampleCv()
    expect(cvSchema.safeParse({ ...cv, meta: { ...cv.meta, templateId: "fancy" } }).success).toBe(false)
    cv.education.push({ ...emptyEducation(), start: "03/2021" })
    expect(cvSchema.safeParse(cv).success).toBe(false)
  })

  it("rejects data that is missing whole sections", () => {
    const cv: Partial<ReturnType<typeof sampleCv>> = sampleCv()
    delete cv.projects
    expect(cvSchema.safeParse(cv).success).toBe(false)
  })
})

describe("yearMonthSchema", () => {
  it.each(["", "2021", "2021-01", "2021-12"])("accepts %j", (v) => expect(yearMonthSchema.safeParse(v).success).toBe(true))
  it.each(["2021-13", "2021-1", "21", "Mar 2021"])("rejects %j", (v) => expect(yearMonthSchema.safeParse(v).success).toBe(false))
})

describe("compareYearMonth", () => {
  it("orders month dates", () => expect(compareYearMonth("2021-03", "2021-11")).toBeLessThan(0))
  it("compares by year when one side is year-only", () => {
    expect(compareYearMonth("2020", "2020-06")).toBe(0)
    expect(compareYearMonth("2019", "2020-06")).toBeLessThan(0)
  })
})

describe("formatDateRange", () => {
  it.each([
    [{ start: "2021-03", end: "2024-06", current: false }, "Mar 2021 – Jun 2024"],
    [{ start: "2021-03", end: "", current: true }, "Mar 2021 – Present"],
    [{ start: "2015", end: "2019", current: false }, "2015 – 2019"],
    [{ start: "2015", end: "", current: false }, "2015"],
    [{ start: "", end: "", current: false }, ""],
  ])("formats %j as %j", (range, expected) => expect(formatDateRange(range)).toBe(expected))
})

describe("cvIssues", () => {
  it("asks for a name on an empty CV and nothing else", () => {
    expect(cvIssues(emptyCv("x", NOW)).map((i) => i.path)).toEqual(["basics.name"])
  })

  it("flags an invalid email but not an empty one", () => {
    const cv = sampleCv()
    expect(cvIssues(cv)).toEqual([])
    cv.basics.email = "jane@"
    expect(cvIssues(cv).map((i) => i.path)).toEqual(["basics.email"])
  })

  it("flags an end date before the start date, keyed by entry id", () => {
    const cv = sampleCv()
    const job = { ...emptyExperience(), start: "2022-05", end: "2021-01" }
    cv.experience.push(job)
    expect(cvIssues(cv)).toEqual([{ path: `experience.${job.id}.end`, message: expect.stringContaining("before the start") }])
  })

  it("accepts a current job without an end date, but asks for one otherwise", () => {
    const cv = sampleCv()
    const job = { ...emptyExperience(), start: "2022-05", current: true }
    cv.experience.push(job)
    expect(cvIssues(cv)).toEqual([])
    job.current = false
    expect(cvIssues(cv).map((i) => i.path)).toEqual([`experience.${job.id}.end`])
  })

  it("asks for a start date when only an end date is set", () => {
    const cv = sampleCv()
    const course = { ...emptyEducation(), end: "2019" }
    cv.education.push(course)
    expect(cvIssues(cv).map((i) => i.path)).toEqual([`education.${course.id}.start`])
  })

  it("checks link addresses loosely", () => {
    const cv = sampleCv()
    cv.basics.links.push({ id: "l1", label: "LinkedIn", url: "linkedin.com/in/jane" }, { id: "l2", label: "Site", url: "not a url" })
    expect(cvIssues(cv).map((i) => i.path)).toEqual(["basics.links.l2.url"])
  })
})
