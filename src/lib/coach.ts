import type { Cv } from "@/lib/schema/cv"

// Bullet coach: plain rules, no AI, so it's instant, free and works offline. Tips say what to fix in
// the person's own words; none suggests a bigger verb ("Led", "Managed"), so the coach can't push
// anyone into overstating what they did (design.md 8, the same honesty rule as tailoring).

export type Tip = { id: "opening" | "pronoun" | "filler" | "long" | "short" | "repeat" | "number"; text: string }

const WEAK_OPENINGS = [
  "responsible for",
  "worked on",
  "worked with",
  "helped",
  "helped with",
  "assisted",
  "assisted with",
  "involved in",
  "tasked with",
  "in charge of",
  "duties included",
  "participated in",
  "was part of",
]
const PRONOUNS = /\b(i|me|my|we|our)\b/i
const FILLERS = ["various", "etc", "successfully", "hard-working", "hardworking", "team player", "results-driven", "go-getter", "synergy"]
const LONG_CHARS = 220
const SHORT_WORDS = 4

const firstWord = (text: string) => (text.trim().match(/^[\p{L}]+/u)?.[0] ?? "").toLowerCase()

/** Opening words used by three or more coached bullets in the CV, with their counts. */
export function repeatedOpenings(cv: Cv): Map<string, number> {
  const counts = new Map<string, number>()
  for (const b of [...cv.experience.flatMap((e) => e.bullets), ...cv.projects.flatMap((p) => p.bullets)]) {
    const w = firstWord(b.text)
    if (w.length > 2) counts.set(w, (counts.get(w) ?? 0) + 1)
  }
  return new Map([...counts].filter(([, n]) => n >= 3))
}

/** Tips for one bullet, most useful first. `repeats` comes from repeatedOpenings for the whole CV. */
export function coachBullet(text: string, repeats: Map<string, number> = new Map()): Tip[] {
  const t = text.trim()
  if (!t) return []
  const lower = t.toLowerCase()
  const tips: Tip[] = []

  const weak = WEAK_OPENINGS.find((w) => lower.startsWith(w + " ") || lower === w)
  if (weak)
    tips.push({
      id: "opening",
      text: `Starts with "${t.slice(0, weak.length)}". Start with what you did yourself, for example Built, Wrote, Ran or Fixed.`,
    })
  if (PRONOUNS.test(t)) tips.push({ id: "pronoun", text: 'CV bullets leave out "I", "my" and "we". Start with the verb.' })
  const filler = FILLERS.find((f) => new RegExp(`(^|[^\\p{L}-])${f}([^\\p{L}-]|$)`, "iu").test(t))
  if (filler) tips.push({ id: "filler", text: `"${filler}" says little. Name the specific thing, or cut it.` })
  if (t.length > LONG_CHARS) tips.push({ id: "long", text: "Long for one bullet. Keep it to one or two lines, or split it in two." })
  else if (t.split(/\s+/).length < SHORT_WORDS) tips.push({ id: "short", text: "Very short. Say what you did and what came of it." })
  const word = firstWord(t)
  const count = repeats.get(word)
  if (count) tips.push({ id: "repeat", text: `${count} bullets start with "${t.slice(0, word.length)}". Vary the opening verbs.` })
  if (!/\d/.test(t) && !tips.some((x) => x.id === "short"))
    tips.push({ id: "number", text: "No number yet. If you know a real one (people, time, money, a percentage), add it." })
  return tips
}
