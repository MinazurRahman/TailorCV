import type { JobAnalysis } from "@/lib/ai/schemas"
import { buildDocument } from "@/lib/export/document"
import type { Cv } from "@/lib/schema/cv"

// Deterministic keyword match between a CV and a job (TASKS.md Phase 5). No AI involved, so the
// same CV and job always give the same score, before and after tailoring.

/** Common spellings mapped to one canonical form, applied to whole phrases after lowercasing. */
// Framework names ending in ".js" come before bare "js", which would otherwise rewrite them.
const SYNONYMS: [RegExp, string][] = [
  [/\bnode(\.?js)?\b/g, "nodejs"],
  [/\breact(\.?js)?\b/g, "react"],
  [/\bnext(\.?js)\b/g, "nextjs"],
  [/\bvue(\.?js)?\b/g, "vue"],
  [/\b(js|java script)\b/g, "javascript"],
  [/\b(ts)\b/g, "typescript"],
  [/\b(ml)\b/g, "machine learning"],
  [/\b(ai)\b/g, "artificial intelligence"],
  [/\b(nlp)\b/g, "natural language processing"],
  [/\b(k8s)\b/g, "kubernetes"],
  [/\bpostgres(ql)?\b/g, "postgresql"],
  [/\b(gcp)\b/g, "google cloud"],
  [/\b(amazon web services)\b/g, "aws"],
  [/\bci ?\/ ?cd\b/g, "cicd"],
  [/\b(ux)\b/g, "user experience"],
  [/\b(ui)\b/g, "user interface"],
  [/\bms excel\b/g, "excel"],
  [/\be-?mail\b/g, "email"],
]

const CANONICAL = new Set(SYNONYMS.flatMap(([, canonical]) => canonical.split(" ")))

/**
 * Light stemming so "designing", "designed", "designs" and "design" match, and "prototypes"
 * matches "prototype": drop one ending (ing, ed, or s but not ss), then a trailing e.
 */
function stem(word: string) {
  if (word.length <= 3 || CANONICAL.has(word) || /[0-9+#]/.test(word)) return word
  const base = word.replace(/(ing|ed)$/, "").replace(/([^s])s$/, "$1")
  return base.length > 2 ? base.replace(/e$/, "") : word
}

export function normalizeTokens(text: string): string[] {
  let t = text.toLowerCase()
  for (const [pattern, canonical] of SYNONYMS) t = t.replace(pattern, canonical)
  return (t.match(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu) ?? []).map(stem)
}

/** True when the needle's tokens appear in the haystack in order and next to each other. */
export function containsPhrase(haystack: string[], needle: string[]) {
  if (needle.length === 0) return false
  outer: for (let i = 0; i <= haystack.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) if (haystack[i + j] !== needle[j]) continue outer
    return true
  }
  return false
}

export type KeywordResult = { term: string; required: boolean }
export type MatchResult = { score: number | null; matched: KeywordResult[]; missing: KeywordResult[] }

/** Keywords scored for a job: required and preferred skills, falling back to keywords when both are empty. */
export function jobKeywords(job: Pick<JobAnalysis, "requiredSkills" | "preferredSkills" | "keywords">): KeywordResult[] {
  const seen = new Set<string>()
  const out: KeywordResult[] = []
  const add = (term: string, required: boolean) => {
    const key = normalizeTokens(term).join(" ")
    if (!key || seen.has(key)) return
    seen.add(key)
    out.push({ term: term.trim(), required })
  }
  job.requiredSkills.forEach((t) => add(t, true))
  job.preferredSkills.forEach((t) => add(t, false))
  if (out.length === 0) job.keywords.forEach((t) => add(t, false))
  return out
}

/**
 * Score = weighted share of the job's keywords that appear in the CV text.
 * Required keywords count twice as much as preferred ones. Null when the job has no keywords.
 */
export function matchCv(cv: Cv, job: Pick<JobAnalysis, "requiredSkills" | "preferredSkills" | "keywords">): MatchResult {
  const keywords = jobKeywords(job)
  if (keywords.length === 0) return { score: null, matched: [], missing: [] }
  const text = normalizeTokens(buildDocument(cv).map((b) => b.text).join(" \n "))
  const matched: KeywordResult[] = []
  const missing: KeywordResult[] = []
  for (const k of keywords) (containsPhrase(text, normalizeTokens(k.term)) ? matched : missing).push(k)
  const weight = (list: KeywordResult[]) => list.reduce((sum, k) => sum + (k.required ? 2 : 1), 0)
  return { score: Math.round((100 * weight(matched)) / weight(keywords)), matched, missing }
}
