import { containsPhrase, normalizeTokens } from "@/lib/match/score"
import { formatDateRange, type Cv } from "@/lib/schema/cv"
import { ApiError } from "@/lib/security/errors"
import { FACT_PATH, resolveTarget } from "./changes"
import type { JobAnalysis, ProposedChange, ReviewedChange } from "./schemas"

// The no-fabrication check (TASKS.md Phase 4, SECURITY.md 5.3). The model's proposals are compared
// with the source CV: anything new (numbers, named entities, tools or skills) flags the change as
// suspicious so it is never part of "Accept all"; any attempt to change a fact rejects the response.

const lower = (s: string) => s.toLowerCase()
const TOKEN = /[\p{L}\p{N}][\p{L}\p{N}+#.]*[\p{L}\p{N}+#]|[\p{L}\p{N}]/gu
const NUMBER = /\d+(?:[.,]\d+)*/g

/** The source CV as raw text, raw tokens, numbers, and normalised tokens (stemmed, synonyms applied). */
type Corpus = { text: string; tokens: Set<string>; numbers: Set<string>; norm: string[] }

function corpusOf(cv: Cv, confirmedExtraSkills: string[]): Corpus {
  const strings = [
    // Not the photo: its base64 would add junk "words" that could make invented terms look known.
    ...Object.entries(cv.basics).flatMap(([key, v]) => (key !== "photo" && typeof v === "string" ? [v] : [])),
    ...cv.basics.links.flatMap((l) => [l.label, l.url]),
    cv.summary,
    ...cv.experience.flatMap((e) => [e.title, e.company, e.location, e.start, e.end, formatDateRange(e), ...e.bullets.map((b) => b.text)]),
    ...cv.education.flatMap((e) => [e.institution, e.degree, e.field, e.start, e.end, formatDateRange(e), ...e.details.map((d) => d.text)]),
    ...cv.skills.flatMap((g) => [g.name, ...g.items]),
    ...cv.certifications.flatMap((c) => [c.name, c.issuer, c.date]),
    ...cv.projects.flatMap((p) => [p.name, p.description, p.link, ...p.bullets.map((b) => b.text)]),
    ...confirmedExtraSkills,
  ]
  const text = lower(strings.join("\n"))
  return {
    text,
    tokens: new Set(text.match(TOKEN) ?? []),
    numbers: new Set((text.match(NUMBER) ?? []).map((n) => n.replace(/,/g, ""))),
    norm: normalizeTokens(text),
  }
}

/** In the CV as written, or in another form ("design system" for "design systems", "JS" for "JavaScript"). */
const known = (term: string, corpus: Corpus) => {
  const t = lower(term.trim())
  const literal = t.includes(" ") ? corpus.text.includes(t) : corpus.tokens.has(t) || corpus.tokens.has(t.replace(/[.,;:]+$/, ""))
  return literal || containsPhrase(corpus.norm, normalizeTokens(t))
}

// Words that raise the level of responsibility or seniority. A rewrite may keep them, never introduce them:
// "Worked on the redesign" must not become "Led the redesign". Found with a real model.
const ESCALATION = [
  "led", "lead", "leading", "head", "headed", "owned", "own", "ownership", "managed", "manager", "directed", "director",
  "spearheaded", "championed", "pioneered", "architected", "oversaw", "supervised", "mentored", "senior", "principal",
  "expert", "chief",
]
const ESCALATION_STEMS = new Set(ESCALATION.flatMap((w) => normalizeTokens(w)))

/** Responsibility or seniority words in the rewrite that the original text doesn't contain. */
export function escalations(before: string, after: string): string[] {
  const had = new Set(normalizeTokens(before))
  const words = after.match(/[\p{L}]+/gu) ?? []
  return [...new Set(words.filter((w) => normalizeTokens(w).some((s) => ESCALATION_STEMS.has(s) && !had.has(s))).map((w) => w.toLowerCase()))]
}

/** Plain-language reasons a piece of proposed text adds something the CV doesn't contain. */
export function newFacts(after: string, corpus: Corpus, jobTerms: string[], before = ""): string[] {
  const flags = new Set<string>()
  for (const word of escalations(before, after))
    flags.add(`Says "${word}", which the original doesn't. Check it matches your real role and responsibility.`)
  for (const raw of after.match(/(?:[$€£¥₹]\s?)?\d+(?:[.,]\d+)*\s?(?:%|percent\b|k\b|m\b|bn\b|x\b)?/gi) ?? []) {
    const core = (raw.match(NUMBER) ?? [""])[0].replace(/,/g, "")
    if (core && !corpus.numbers.has(core)) flags.add(`Adds "${raw.trim()}", which isn't in your CV.`)
  }
  // Capitalised words that are not at the start of a sentence are names: employers, products, tools.
  const sentences = after.split(/(?<=[.!?:;])\s+/)
  for (const sentence of sentences) {
    const words = sentence.match(/[\p{L}\p{N}][\p{L}\p{N}+#.&-]*[\p{L}\p{N}+#]|[\p{L}\p{N}]/gu) ?? []
    words.slice(1).forEach((w) => {
      if (/^\p{Lu}/u.test(w) && w.length > 1 && !known(w, corpus)) flags.add(`Mentions "${w}", which isn't in your CV.`)
    })
  }
  // Job terms are matched after normalisation, so "a design system" still counts as "design systems".
  const afterNorm = normalizeTokens(after)
  for (const term of jobTerms) {
    if (containsPhrase(afterNorm, normalizeTokens(term)) && !known(term, corpus))
      flags.add(`Adds "${term}" from the job description. Add it only if it is true for you.`)
  }
  return [...flags]
}

/**
 * Cover letters are checked like tailored text (SECURITY.md 5.3): a sentence that claims a number,
 * name, tool or responsibility the CV doesn't show is flagged. The job's own title and company may be
 * named. Runs on the server for the first draft and in the browser as the person edits.
 */
export function letterFlags(cv: Cv, job: JobAnalysis, paragraph: string): string[] {
  const corpus = corpusOf(cv, [job.title, job.company ?? ""])
  const jobTerms = [...new Set([...job.requiredSkills, ...job.preferredSkills, ...job.tools, ...job.keywords])].filter((t) => t.trim().length > 1)
  return newFacts(paragraph, corpus, jobTerms, corpus.text)
}

export function reviewChanges(
  source: Cv,
  proposed: ProposedChange[],
  job: JobAnalysis,
  confirmedExtraSkills: string[]
): { changes: ReviewedChange[]; dropped: number } {
  if (proposed.some((c) => FACT_PATH.test(c.path))) throw new ApiError("facts_changed")

  const corpus = corpusOf(source, confirmedExtraSkills)
  const jobTerms = [...new Set([...job.requiredSkills, ...job.preferredSkills, ...job.tools, ...job.keywords])].filter((t) => t.trim().length > 1)
  const seen = new Set<string>()
  const changes: ReviewedChange[] = []

  for (const change of proposed) {
    const target = resolveTarget(change.path)
    const before = target?.get(source)
    if (!target || before === undefined || seen.has(change.path)) continue
    let after: string | string[]
    let flags: string[] = []

    if (target.kind === "text") {
      if (typeof change.after !== "string") continue
      after = change.after.replace(/\s+/g, " ").trim()
      if (!after || after === (before as string).trim()) continue
      flags = newFacts(after, corpus, jobTerms, before as string)
    } else if (target.kind === "order") {
      const ids = before as string[]
      if (!Array.isArray(change.after) || change.after.length !== ids.length || !ids.every((id) => change.after.includes(id))) continue
      if (change.after.every((id, i) => id === ids[i])) continue
      after = change.after
    } else {
      if (!Array.isArray(change.after)) continue
      after = [...new Set(change.after.map((s) => s.trim()).filter(Boolean))]
      if (after.length === 0 || after.join("\n") === (before as string[]).join("\n")) continue
      flags = after.filter((s) => !known(s, corpus)).map((s) => `Adds the skill "${s}", which isn't in your CV. Add it only if it is true for you.`)
    }

    seen.add(change.path)
    changes.push({
      id: `change-${changes.length + 1}`,
      path: change.path,
      kind: target.kind,
      label: target.label(source),
      before,
      after,
      reason: change.reason,
      keywordsUsed: change.keywordsUsed,
      suspicious: flags.length > 0,
      flags,
    })
  }
  return { changes, dropped: proposed.length - changes.length }
}
