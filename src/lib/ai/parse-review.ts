import type { z } from "zod"
import type { parsedCvOutputSchema } from "./schemas"

export type ParsedCv = Exclude<z.infer<typeof parsedCvOutputSchema>, { error: string }>

/**
 * Models sometimes return each skill as its own empty group (["Figma", []]). Groups without items
 * are folded into one "Skills" group, so the editor and exports don't show empty headings.
 */
export function tidySkillGroups(groups: { name: string; items: string[] }[]) {
  const filled = groups.filter((g) => g.items.some((s) => s.trim()))
  const loose = groups.filter((g) => !g.items.some((s) => s.trim()) && g.name.trim()).map((g) => g.name.trim())
  if (loose.length === 0) return filled
  const target = filled.find((g) => /^skills?$/i.test(g.name.trim()))
  if (target) return filled.map((g) => (g === target ? { ...g, items: [...g.items, ...loose] } : g))
  return [...filled, { name: "Skills", items: loose }]
}

const flatten = (s: string) => s.toLowerCase().replace(/[•●▪◦‣∙*·–—-]/g, " ").replace(/\s+/g, " ").trim()

/**
 * The parser structures, it doesn't rewrite (TASKS.md Phase 6). Any summary, bullet or project text
 * that doesn't appear in the file word for word (ignoring case, spacing and bullet characters) is
 * listed for the person to check.
 */
export function rewordedLines(source: string, out: ParsedCv): string[] {
  const file = flatten(source)
  const missing = (s: string) => s.trim() !== "" && !file.includes(flatten(s))
  const notes: string[] = []
  if (missing(out.summary)) notes.push("Summary: check it matches your file word for word")
  out.experience.forEach((e, i) => {
    const name = [e.title, e.company].filter((s) => s.trim()).join(", ") || `entry ${i + 1}`
    const count = e.bullets.filter(missing).length
    if (count) notes.push(`Experience, ${name}: ${count === 1 ? "a bullet" : `${count} bullets`} may not match your file word for word`)
  })
  out.projects.forEach((p, i) => {
    if ([p.description, ...p.bullets].some(missing)) notes.push(`Projects, ${p.name.trim() || `entry ${i + 1}`}: check the wording against your file`)
  })
  return notes
}
