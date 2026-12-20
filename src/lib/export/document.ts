import { EMAIL, formatDateRange, formatYearMonth, URLISH, type Cv } from "@/lib/schema/cv"
import { TEMPLATES } from "./templates"

/**
 * The CV as an ordered list of blocks. The paper preview, DOCX, PDF and TXT are all
 * rendered from this one list, so every output has the same content in the same order.
 */
export type BlockKind = "photo" | "name" | "headline" | "contact" | "heading" | "title" | "meta" | "paragraph" | "bullet"
export type Gap = "none" | "entry" | "section"
/** A piece of a line; with `href` it becomes a clickable link in the preview, DOCX and PDF. */
export type Part = { text: string; href?: string }
/**
 * `text` is the line as plain text, which TXT and matching use. `parts`, when present, is how the
 * preview, DOCX and PDF draw it: a link shows its name ("LinkedIn") and keeps the address in `href`,
 * while `text` spells the address out ("LinkedIn: linkedin.com/in/…") so plain text loses nothing.
 * A photo block carries its image in `src`.
 */
export type Block = { kind: BlockKind; text: string; gap: Gap; parts?: Part[]; src?: string }

/** Standard ATS headings (design.md section 10), in this fixed order. */
export const SECTION_HEADINGS = ["Summary", "Experience", "Education", "Skills", "Certifications", "Projects"] as const

// SECURITY.md 4.4: content is data. Control characters, zero-width characters and bidirectional
// overrides are removed before any renderer sees the text (they hide text from readers or reorder it).
const UNSAFE_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F­​-‏‪-‮⁠-⁩﻿]/g

const clean = (s: string) => s.replace(UNSAFE_CHARS, "").replace(/\s+/g, " ").trim()
const join = (separator: string, ...parts: string[]) => parts.map(clean).filter(Boolean).join(separator)
const displayUrl = (url: string) => clean(url).replace(/^https?:\/\//i, "").replace(/\/$/, "")

/**
 * SECURITY.md 4.4: a link in an exported file goes only to an http(s) web address or an email.
 * Anything else (javascript:, data:, file:) is shown as plain text and never made clickable.
 */
export function safeHref(value: string): string | undefined {
  const v = clean(value)
  if (EMAIL.test(v)) return `mailto:${v}`
  if (!URLISH.test(v)) return undefined
  try {
    const url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`)
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined
  } catch {
    return undefined
  }
}

type Line = { text: string; parts: Part[] }
type Piece = { text: string; href?: string; label?: string }

/**
 * Pieces joined by " | ". A piece with a name and a safe address shows the name as a link; without
 * a name it shows the address itself. An unsafe address is never linked.
 */
function linkedLine(pieces: Piece[]): Line | null {
  const kept = pieces.map((p) => ({ ...p, text: clean(p.text), label: clean(p.label ?? "") })).filter((p) => p.text)
  if (!kept.length) return null
  const shown = kept.map((p): Part => (p.href ? { text: p.label && p.href ? p.label : p.text, href: p.href } : { text: p.text }))
  const parts = shown.flatMap((p, i): Part[] => (i ? [{ text: " | " }, p] : [p]))
  const text = kept.map((p) => (p.label && p.href ? `${p.label}: ${p.text}` : p.text)).join(" | ")
  return { text, parts }
}

type Entry = Block[]

function entry(title: string, meta: string | Line | null, lines: { kind: "paragraph" | "bullet"; text: string }[]): Entry {
  const blocks: Block[] = []
  if (clean(title)) blocks.push({ kind: "title", text: clean(title), gap: "entry" })
  const metaLine = typeof meta === "string" ? (clean(meta) ? { text: clean(meta) } : null) : meta
  if (metaLine) blocks.push({ kind: "meta", ...metaLine, gap: blocks.length ? "none" : "entry" })
  for (const line of lines)
    if (clean(line.text)) blocks.push({ kind: line.kind, text: clean(line.text), gap: blocks.length ? "none" : "entry" })
  return blocks
}

/** Name, headline and contact line (with the photo on the Profile templates). Shared by the CV and its cover letter. */
function headerBlocks(cv: Cv, photo: boolean): Block[] {
  const blocks: Block[] = []
  const { basics } = cv
  if (photo && TEMPLATES[cv.meta.templateId].photo && basics.photo) blocks.push({ kind: "photo", text: "", src: basics.photo, gap: "none" })
  if (clean(basics.name)) blocks.push({ kind: "name", text: clean(basics.name), gap: "none" })
  if (clean(basics.headline)) blocks.push({ kind: "headline", text: clean(basics.headline), gap: "none" })
  const contact = linkedLine([
    { text: basics.email, href: EMAIL.test(clean(basics.email)) ? safeHref(basics.email) : undefined },
    { text: basics.phone },
    { text: basics.location },
    ...basics.links.map((l) => ({ text: displayUrl(l.url), href: safeHref(l.url), label: l.label })),
  ])
  if (contact) blocks.push({ kind: "contact", ...contact, gap: "none" })
  return blocks
}

/**
 * The cover letter, in the CV's template so the two match: the same header, then a greeting, the
 * body paragraphs and a sign-off with the person's name. The model never sees the name; it's added here.
 */
export function buildLetterDocument(cv: Cv): Block[] {
  const body = (cv.coverLetter?.paragraphs ?? []).map(clean).filter(Boolean)
  if (!body.length) return headerBlocks(cv, false)
  const name = clean(cv.basics.name)
  return [
    ...headerBlocks(cv, false),
    { kind: "paragraph", text: "Dear hiring manager,", gap: "section" },
    ...body.map((text): Block => ({ kind: "paragraph", text, gap: "entry" })),
    { kind: "paragraph", text: "Kind regards,", gap: "entry" },
    ...(name ? [{ kind: "paragraph" as const, text: name, gap: "none" as const }] : []),
  ]
}

export function buildDocument(cv: Cv): Block[] {
  const blocks: Block[] = headerBlocks(cv, true)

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
      entry(
        p.name,
        linkedLine([
          { text: displayUrl(p.link), href: safeHref(p.link), label: "Live site" },
          { text: displayUrl(p.repo ?? ""), href: safeHref(p.repo ?? ""), label: "Code" },
        ]),
        [{ kind: "paragraph", text: p.description }, ...p.bullets.map((b) => ({ kind: "bullet" as const, text: b.text }))]
      )
    )
  )
  // Skills and certifications read as a tight list, not separate entries.
  for (let i = 1; i < blocks.length; i++)
    if (blocks[i].kind === "paragraph" && blocks[i].gap === "entry" && blocks[i - 1].kind === "paragraph") blocks[i].gap = "none"
  return blocks
}
