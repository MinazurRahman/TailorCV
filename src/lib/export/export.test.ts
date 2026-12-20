import { describe, expect, it } from "vitest"
import { cvSchema, emptyCv, emptyExperience, type Cv } from "@/lib/schema/cv"
import { fullCv, TINY_JPEG } from "@/test/fixtures"
import { atsCheck } from "./atsCheck"
import { buildDocument, buildLetterDocument, safeHref } from "./document"
import { exportFileName } from "./export-file"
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
        "jane@example.com | +44 7700 900123 | Leeds, UK | LinkedIn: linkedin.com/in/jane",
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

describe("links", () => {
  it("only makes web addresses and emails clickable", () => {
    expect(safeHref("linkedin.com/in/jane")).toBe("https://linkedin.com/in/jane")
    expect(safeHref("http://jane.dev/work")).toBe("http://jane.dev/work")
    expect(safeHref("jane@example.com")).toBe("mailto:jane@example.com")
    for (const bad of ["javascript:alert(1)", "data:text/html,hi", "file:///etc/passwd", "not a link", ""]) expect(safeHref(bad), bad).toBeUndefined()
  })

  it("shows a profile link by its name, and spells the address out in plain text", () => {
    const cv = fullCv()
    const contact = buildDocument(cv).find((b) => b.kind === "contact")!
    expect(contact.parts).toContainEqual({ text: "jane@example.com", href: "mailto:jane@example.com" })
    expect(contact.parts).toContainEqual({ text: "LinkedIn", href: "https://linkedin.com/in/jane/" })
    expect(contact.text).toContain("LinkedIn: linkedin.com/in/jane")

    cv.basics.links[0].label = ""
    const unnamed = buildDocument(cv).find((b) => b.kind === "contact")!
    expect(unnamed.parts).toContainEqual({ text: "linkedin.com/in/jane", href: "https://linkedin.com/in/jane/" })
  })

  it("shows a project's live and code links, and never links an unsafe address", () => {
    const cv = fullCv()
    cv.projects = [{ id: "p1", name: "Trip planner", description: "", bullets: [], link: "trips.example.com", repo: "github.com/jane/trips" }]
    const meta = buildDocument(cv).find((b) => b.kind === "meta" && b.text.includes("trips"))!
    expect(meta.text).toBe("Live site: trips.example.com | Code: github.com/jane/trips")
    expect(meta.parts!.filter((p) => p.href)).toEqual([
      { text: "Live site", href: "https://trips.example.com/" },
      { text: "Code", href: "https://github.com/jane/trips" },
    ])

    cv.projects[0].link = "javascript:alert(1)"
    cv.projects[0].repo = undefined
    const unsafe = buildDocument(cv).find((b) => b.kind === "meta" && b.text.includes("javascript"))!
    expect(unsafe.parts!.some((p) => p.href)).toBe(false)
  })
})

describe("photo", () => {
  const withPhoto = (templateId: Cv["meta"]["templateId"]) => {
    const cv = fullCv()
    cv.basics.photo = TINY_JPEG
    cv.meta.templateId = templateId
    return cv
  }

  it("appears first, and only on the Profile templates", () => {
    expect(buildDocument(withPhoto("profile"))[0]).toMatchObject({ kind: "photo", src: TINY_JPEG })
    expect(buildDocument(withPhoto("classic")).some((b) => b.kind === "photo")).toBe(false)
  })

  it("is left out of the plain-text export", () => {
    expect(buildTxt(buildDocument(withPhoto("profile"))).startsWith("Jane Doe\n")).toBe(true)
  })

  it("is warned about in the ATS check only when it is shown", () => {
    expect(atsCheck(withPhoto("profile")).find((c) => c.id === "photo")?.status).toBe("warn")
    expect(atsCheck(withPhoto("classic")).find((c) => c.id === "photo")).toBeUndefined()
  })

  it("must be a JPEG data URL of limited size", () => {
    expect(cvSchema.safeParse(withPhoto("profile")).success).toBe(true)
    for (const photo of ["data:image/svg+xml;base64,PHN2Zz4=", "https://example.com/me.jpg", `data:image/jpeg;base64,${"A".repeat(130_000)}`]) {
      const cv = withPhoto("profile")
      cv.basics.photo = photo
      expect(cvSchema.safeParse(cv).success, photo.slice(0, 30)).toBe(false)
    }
  })
})

describe("cover letter document", () => {
  it("adds the greeting, sign-off and name around the body, with the CV's header and no photo", () => {
    const cv = fullCv()
    cv.meta.templateId = "profile"
    cv.basics.photo = TINY_JPEG
    cv.coverLetter = { paragraphs: ["First paragraph.", "  ", "Second paragraph."], updatedAt: "2026-12-01T10:00:00.000Z" }
    const blocks = buildLetterDocument(cv)
    expect(blocks.some((b) => b.kind === "photo")).toBe(false)
    expect(blocks.filter((b) => b.kind === "paragraph").map((b) => b.text)).toEqual([
      "Dear hiring manager,",
      "First paragraph.",
      "Second paragraph.",
      "Kind regards,",
      "Jane Doe",
    ])
    expect(blocks.find((b) => b.kind === "contact")?.text).toContain("jane@example.com")
  })

  it("is only the header until a letter is written", () => {
    expect(buildLetterDocument(fullCv()).map((b) => b.kind)).toEqual(["name", "headline", "contact"])
  })

  it("names files after the person", () => {
    expect(exportFileName(fullCv())).toBe("Jane-Doe-CV")
  })
})
