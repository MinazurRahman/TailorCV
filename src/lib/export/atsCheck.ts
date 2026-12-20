import type { Cv } from "@/lib/schema/cv"
import { TEMPLATES } from "./templates"

export type AtsCheck = { id: string; status: "pass" | "warn"; title: string; detail: string }

// Symbols that parsers often drop or garble: emoji, dingbats, geometric bullets, private-use glyphs.
const RISKY_CHARS = /[\p{Extended_Pictographic}•‣■-◿☀-➿-�]/u

const filled = (...parts: string[]) => parts.some((p) => p.trim() !== "")

/**
 * Checks for the things that most often stop an applicant tracking system reading a CV.
 * The templates already guarantee a single column, standard headings and real text.
 * pageCount comes from the paper preview; when it is unknown the length check is skipped.
 */
export function atsCheck(cv: Cv, pageCount?: number): AtsCheck[] {
  const checks: AtsCheck[] = []
  const add = (id: string, ok: boolean, title: string, pass: string, warn: string) =>
    checks.push({ id, status: ok ? "pass" : "warn", title, detail: ok ? pass : warn })

  add("layout", true, "Single-column layout", "Every template uses one column with real text and list items.", "")

  if (TEMPLATES[cv.meta.templateId].photo && cv.basics.photo)
    add(
      "photo",
      false,
      "Photo",
      "",
      "This CV shows your photo. Some applicant tracking systems skip images, and many employers in the UK, the US and Canada prefer CVs without one. Choose Classic, Compact or Spacious to leave it out."
    )

  const hasHistory =
    cv.experience.some((e) => filled(e.title, e.company)) || cv.education.some((e) => filled(e.institution, e.degree))
  add(
    "headings",
    hasHistory,
    "Standard headings",
    "Sections use the headings applicant tracking systems look for.",
    "Add at least one Experience or Education entry so the CV has the sections systems expect."
  )

  const { basics } = cv
  const missing = [
    !basics.name.trim() && "your name",
    !basics.email.trim() && "an email address",
    !basics.phone.trim() && "a phone number",
  ].filter(Boolean)
  add(
    "contact",
    missing.length === 0,
    "Contact details",
    "Name, email and phone are in the body of the CV.",
    `Add ${missing.join(", ").replace(/, ([^,]*)$/, " and $1")} in Basic information.`
  )

  const emptyEntries =
    cv.experience.filter((e) => !filled(e.title, e.company)).length +
    cv.education.filter((e) => !filled(e.institution, e.degree)).length +
    cv.skills.filter((g) => !g.items.some((s) => s.trim())).length +
    cv.certifications.filter((c) => !c.name.trim()).length +
    cv.projects.filter((p) => !p.name.trim()).length
  add(
    "empty",
    emptyEntries === 0,
    "No empty entries",
    "Every entry has content.",
    `${emptyEntries} ${emptyEntries === 1 ? "entry is" : "entries are"} empty and will be left out. Fill ${emptyEntries === 1 ? "it" : "them"} in or remove ${emptyEntries === 1 ? "it" : "them"}.`
  )

  const dates = [...cv.experience, ...cv.education].flatMap((e) => [e.start, e.end]).concat(cv.certifications.map((c) => c.date))
  const withMonth = dates.filter((d) => d.length === 7).length
  const yearOnly = dates.filter((d) => d.length === 4).length
  add(
    "dates",
    withMonth === 0 || yearOnly === 0,
    "Consistent dates",
    "Dates use one format throughout.",
    "Some dates have a month and some only a year. Use the same format for all of them."
  )

  if (pageCount !== undefined)
    add(
      "length",
      pageCount >= 1 && pageCount <= 2,
      "Length",
      `${pageCount} ${pageCount === 1 ? "page" : "pages"}.`,
      `${pageCount} pages. Most recruiters expect one or two; shorten older roles or try the Compact template.`
    )

  const texts = [
    ...Object.values(basics).filter((v): v is string => typeof v === "string"),
    cv.summary,
    ...cv.experience.flatMap((e) => [e.title, e.company, e.location, ...e.bullets.map((b) => b.text)]),
    ...cv.education.flatMap((e) => [e.institution, e.degree, e.field, ...e.details.map((d) => d.text)]),
    ...cv.skills.flatMap((g) => [g.name, ...g.items]),
    ...cv.certifications.flatMap((c) => [c.name, c.issuer]),
    ...cv.projects.flatMap((p) => [p.name, p.description, ...p.bullets.map((b) => b.text)]),
  ]
  const risky = texts.find((t) => RISKY_CHARS.test(t))
  add(
    "characters",
    !risky,
    "Plain characters",
    "No symbols or emoji that parsers tend to drop.",
    "Remove emoji, symbols and bullet characters typed into the text. Bullets are added for you."
  )

  return checks
}
