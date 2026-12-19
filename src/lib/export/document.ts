import { formatDateRange, formatYearMonth, type Cv } from "@/lib/schema/cv"

/**
 * The CV as an ordered list of blocks. The paper preview, DOCX, PDF and TXT are all
 * rendered from this one list, so every output has the same content in the same order.
 */
export type BlockKind = "name" | "headline" | "contact" | "heading" | "title" | "meta" | "paragraph" | "bullet"
export type Gap = "none" | "entry" | "section"
export type Block = { kind: BlockKind; text: string; gap: Gap }

/** Standard ATS headings (design.md section 10), in this fixed order. */
export const SECTION_HEADINGS = ["Summary", "Experience", "Education", "Skills", "Certifications", "Projects"] as const

// SECURITY.md 4.4: content is data. Control characters, zero-width characters and bidirectional
// overrides are removed before any renderer sees the text (they hide text from readers or reorder it).
const UNSAFE_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F­​-‏‪-‮⁠-⁩﻿]/g

const clean = (s: string) => s.replace(UNSAFE_CHARS, "").replace(/\s+/g, " ").trim()
const join = (separator: string, ...parts: string[]) => parts.map(clean).filter(Boolean).join(separator)
const displayUrl = (url: string) => clean(url).replace(/^https?:\/\//i, "").replace(/\/$/, "")

type Entry = Block[]

function entry(title: string, meta: string, lines: { kind: "paragraph" | "bullet"; text: string }[]): Entry {
  const blocks: Block[] = []
  if (clean(title)) blocks.push({ kind: "title", text: clean(title), gap: "entry" })
  if (clean(meta)) blocks.push({ kind: "meta", text: clean(meta), gap: blocks.length ? "none" : "entry" })
  for (const line of lines)
    if (clean(line.text)) blocks.push({ kind: line.kind, text: clean(line.text), gap: blocks.length ? "none" : "entry" })
  return blocks
}

export function buildDocument(cv: Cv): Block[] {
  const blocks: Block[] = []
  const { basics } = cv

  if (clean(basics.name)) blocks.push({ kind: "name", text: clean(basics.name), gap: "none" })
  if (clean(basics.headline)) blocks.push({ kind: "headline", text: clean(basics.headline), gap: "none" })
  const contact = join(" | ", basics.email, basics.phone, basics.location, ...basics.links.map((l) => displayUrl(l.url)))
  if (contact) blocks.push({ kind: "contact", text: contact, gap: "none" })

  const section = (heading: (typeof SECTION_HEADINGS)[number], entries: Entry[]) => {
    const filled = entries.filter((e) => e.length > 0)
    if (!filled.length) return
    blocks.push({ kind: "heading", text: heading, gap: blocks.length ? "section" : "none" })
    filled.forEach((e, i) => blocks.push(...(i === 0 ? [{ ...e[0], gap: "none" as const }, ...e.slice(1)] : e)))
  }

  section("Summary", [entry("", "", [{ kind: "paragraph", text: cv.summary }])])
  section(
    "Experience",
    cv.experience.map((e) =>
      entry(join(", ", e.title, e.company), join(" | ", formatDateRange(e), e.location), e.bullets.map((b) => ({ kind: "bullet", text: b.text })))
    )
  )
  section(
    "Education",
    cv.education.map((e) =>
      entry(
        join(", ", join(" in ", e.degree, e.field), e.institution),
        formatDateRange(e),
        e.details.map((d) => ({ kind: "bullet", text: d.text }))
      )
    )
  )
  section(
    "Skills",
    cv.skills.map((g) => {
      const items = g.items.map(clean).filter(Boolean).join(", ")
      return entry("", "", [{ kind: "paragraph", text: items && clean(g.name) ? `${clean(g.name)}: ${items}` : items }])
    })
  )
  section(
    "Certifications",
    cv.certifications.map((c) => entry("", "", [{ kind: "paragraph", text: join(", ", c.name, c.issuer, formatYearMonth(c.date)) }]))
  )
  section(
    "Projects",
    cv.projects.map((p) =>
      entry(p.name, displayUrl(p.link), [
        { kind: "paragraph", text: p.description },
        ...p.bullets.map((b) => ({ kind: "bullet" as const, text: b.text })),
      ])
    )
  )
  // Skills and certifications read as a tight list, not separate entries.
  for (let i = 1; i < blocks.length; i++)
    if (blocks[i].kind === "paragraph" && blocks[i].gap === "entry" && blocks[i - 1].kind === "paragraph") blocks[i].gap = "none"
  return blocks
}
