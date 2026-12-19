import { describe, expect, it } from "vitest"
import { emptyCv, emptyExperience, type Cv } from "@/lib/schema/cv"
import { fullCv } from "@/test/fixtures"
import { atsCheck } from "./atsCheck"
import { buildDocument } from "./document"
import { paginate } from "./paginate"
import { buildTxt } from "./txt"

describe("buildDocument", () => {
  it("uses standard headings in a fixed order and skips empty sections", () => {
    const headings = buildDocument(fullCv()).filter((b) => b.kind === "heading").map((b) => b.text)
    expect(headings).toEqual(["Summary", "Experience", "Education", "Skills", "Certifications"])
  })

  it("leaves out blank bullets and empty entries", () => {
    const cv = fullCv()
    cv.experience.push(emptyExperience())
    const bullets = buildDocument(cv).filter((b) => b.kind === "bullet").map((b) => b.text)
    expect(bullets).toEqual(["Led the onboarding redesign", "Ran weekly user research"])
  })

  it("strips control, zero-width and bidi-override characters from every block", () => {
    const cv = fullCv()
    cv.basics.name = "Ja​ne\u0007 D‮oe﻿"
    cv.summary = "Hidden⁠ text\u0000 here"
    const text = buildTxt(buildDocument(cv))
    expect(text).toContain("Jane Doe\n")
    expect(text).toContain("Hidden text here\n")
    expect(text).not.toMatch(/[\u0000-\u0008​-‏‪-‮⁠-⁩﻿]/)
  })

  it("keeps accents, other alphabets and emoji intact (the ATS check warns about emoji separately)", () => {
    const cv = fullCv()
    cv.basics.name = "Łukasz Nguyễn Иван"
    expect(buildDocument(cv)[0].text).toBe("Łukasz Nguyễn Иван")
  })

  it("returns nothing for an empty CV", () => {
    expect(buildDocument(emptyCv("x", "2026-01-01T00:00:00.000Z"))).toEqual([])
  })
})

describe("buildTxt", () => {
  it("renders the CV as plain text in reading order", () => {
    expect(buildTxt(buildDocument(fullCv()))).toBe(
      [
        "Jane Doe",
        "Senior product designer",
        "jane@example.com | +44 7700 900123 | Leeds, UK | linkedin.com/in/jane",
        "",
        "Summary",
        "Designer with eight years of experience.",
        "",
        "Experience",
        "Product designer, Acme Ltd",
        "Mar 2021 – Present | Leeds",
        "- Led the onboarding redesign",
        "- Ran weekly user research",
        "",
        "Junior designer, Beta Co",
        "Jan 2018 – Feb 2021",
        "",
        "Education",
        "BA in Graphic design, University of Leeds",
        "Sep 2014 – Jun 2017",
        "",
        "Skills",
        "Design tools: Figma, Prototyping",
        "",
        "Certifications",
        "Google UX Design, Coursera, May 2020",
        "",
      ].join("\n")
    )
  })

  it("keeps consecutive skill groups together without blank lines", () => {
    const cv = fullCv()
    cv.skills.push({ id: "s2", name: "", items: ["Workshops"] })
    expect(buildTxt(buildDocument(cv))).toContain("Design tools: Figma, Prototyping\nWorkshops\n")
  })
})

describe("paginate", () => {
  const b = (kind: Parameters<typeof paginate>[0][number]["kind"], height: number) => ({ kind, height })

  it("fills pages in order", () => {
    expect(paginate([b("paragraph", 40), b("paragraph", 40), b("paragraph", 40)], 100)).toEqual([[0, 1], [2]])
  })

  it("never leaves a heading or entry title at the bottom of a page", () => {
    const blocks = [b("paragraph", 70), b("heading", 10), b("title", 10), b("meta", 10), b("bullet", 10)]
    expect(paginate(blocks, 100)).toEqual([[0], [1, 2, 3, 4]])
  })

  it("places a block taller than a page on its own page instead of looping", () => {
    expect(paginate([b("paragraph", 50), b("paragraph", 300), b("paragraph", 10)], 100)).toEqual([[0], [1], [2]])
  })
})

describe("atsCheck", () => {
  const status = (cv: Cv, pages?: number) => Object.fromEntries(atsCheck(cv, pages).map((c) => [c.id, c.status]))

  it("passes a complete CV", () => {
    expect(Object.values(status(fullCv(), 1)).every((s) => s === "pass")).toBe(true)
  })

  it("warns about missing contact details and names what is missing", () => {
    const cv = fullCv()
    cv.basics.email = ""
    cv.basics.phone = ""
    const contact = atsCheck(cv).find((c) => c.id === "contact")!
    expect(contact.status).toBe("warn")
    expect(contact.detail).toBe("Add an email address and a phone number in Basic information.")
  })

  it("warns when there is no experience or education", () => {
    const cv = fullCv()
    cv.experience = []
    cv.education = []
    expect(status(cv).headings).toBe("warn")
  })

  it("counts empty entries", () => {
    const cv = fullCv()
    cv.experience.push(emptyExperience())
    cv.skills.push({ id: "s2", name: "Languages", items: [" "] })
    const empty = atsCheck(cv).find((c) => c.id === "empty")!
    expect(empty.status).toBe("warn")
    expect(empty.detail).toMatch(/^2 entries are empty/)
  })

  it("warns when month-year and year-only dates are mixed", () => {
    const cv = fullCv()
    cv.education[0].start = "2014"
    expect(status(cv).dates).toBe("warn")
  })

  it("checks length only when the page count is known", () => {
    expect(status(fullCv()).length).toBeUndefined()
    expect(status(fullCv(), 2).length).toBe("pass")
    expect(status(fullCv(), 3).length).toBe("warn")
  })

  it("flags emoji and typed bullet characters", () => {
    const cv = fullCv()
    cv.experience[0].bullets[0].text = "• Led the redesign 🚀"
    expect(status(cv).characters).toBe("warn")
  })

  it("does not flag accented names or en dashes", () => {
    const cv = fullCv()
    cv.basics.name = "Łukasz Żółć"
    cv.summary = "Designer – researcher"
    expect(status(cv).characters).toBe("pass")
  })
})
