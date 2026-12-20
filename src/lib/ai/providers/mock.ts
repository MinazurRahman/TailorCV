import type { Cv } from "@/lib/schema/cv"
import type { AiProvider, AiTask } from "../provider"
import type { JobAnalysis } from "../schemas"

/**
 * AI_PROVIDER=mock: deterministic answers built from the request, so the whole app and its tests
 * run without an API key. The tailor answer deliberately includes one invented metric so the
 * suspicious-change flow is always exercised.
 */
export const mockProvider: AiProvider = {
  name: "mock",
  async complete({ task, user, signal }) {
    if (signal.aborted) throw signal.reason
    return JSON.stringify(MOCKS[task](user))
  },
}

const section = (user: string, tag: string) => {
  const m = user.match(new RegExp(`<${tag}>\\n([\\s\\S]*?)\\n</${tag}>`))
  return m?.[1] ?? ""
}

const KNOWN_TERMS = [
  "TypeScript", "JavaScript", "React", "Next.js", "Node.js", "Python", "SQL", "AWS", "Docker", "Kubernetes",
  "Figma", "Prototyping", "User research", "Design systems", "Accessibility", "Agile", "Scrum", "Jira",
  "Excel", "Tableau", "Power BI", "Communication", "Leadership", "Stakeholder management", "Data analysis",
]
const TOOLS = new Set(["TypeScript", "JavaScript", "React", "Next.js", "Node.js", "Python", "SQL", "AWS", "Docker", "Kubernetes", "Figma", "Jira", "Excel", "Tableau", "Power BI"])
const SOFT = new Set(["Communication", "Leadership", "Stakeholder management"])

const STRONG_VERBS: [RegExp, string][] = [
  [/^(worked on|was responsible for|responsible for)\s+/i, "Delivered "],
  [/^(made|did)\s+/i, "Created "],
  [/^(was in charge of|handled)\s+/i, "Led "],
]

const MOCKS: Record<AiTask, (user: string) => unknown> = {
  analyze_job(user) {
    const text = section(user, "job_description")
    if (text.split(/\s+/).length < 20) return { error: "not_a_job" }
    const found = KNOWN_TERMS.filter((t) => new RegExp(`\\b${t.replace(/[.+]/g, "\\$&")}\\b`, "i").test(text))
    const hard = found.filter((t) => !SOFT.has(t))
    const looking = text.match(/looking for an? ([\p{L} -]{3,60}?) to\b/iu)?.[1]
    const title = section(user, "job_title_hint") || (looking ? looking[0].toUpperCase() + looking.slice(1) : "The role")
    return {
      title,
      company: section(user, "company_hint") || null,
      seniority: /\bsenior\b/i.test(text) ? "senior" : /\b(junior|graduate|entry)\b/i.test(text) ? "entry" : "mid",
      requiredSkills: hard.slice(0, Math.ceil(hard.length / 2)),
      preferredSkills: hard.slice(Math.ceil(hard.length / 2)),
      responsibilities: text
        .split(/\n|(?<=\.)\s+/)
        .map((l) => l.replace(/^[-•*]\s*/, "").trim())
        .filter((l) => l.length > 20 && /\b(you will|lead|work|build|design|manage|present|improve)\b/i.test(l))
        .slice(0, 5),
      keywords: found,
      tools: found.filter((t) => TOOLS.has(t)),
      softSkills: found.filter((t) => SOFT.has(t)),
    }
  },

  tailor(user) {
    let cv: Pick<Cv, "summary" | "experience" | "skills">
    let job: JobAnalysis
    try {
      cv = JSON.parse(section(user, "cv_json"))
      job = JSON.parse(section(user, "job_analysis"))
    } catch {
      return { error: "not_a_cv" }
    }
    const keywords = job.keywords.map((k) => k.toLowerCase())
    const mentions = (s: string) => keywords.some((k) => s.toLowerCase().includes(k))
    const changes: unknown[] = []

    for (const entry of cv.experience) {
      for (const bullet of entry.bullets.slice(0, 3)) {
        if (entry === cv.experience[0] && bullet === entry.bullets.at(-1)) continue
        const rewritten = STRONG_VERBS.reduce((t, [re, verb]) => t.replace(re, verb), bullet.text.trim()).replace(/\.$/, "")
        if (rewritten && rewritten !== bullet.text)
          changes.push({ path: `experience.${entry.id}.bullets.${bullet.id}`, after: rewritten, reason: "Starts with a stronger verb.", keywordsUsed: [] })
      }
      const ordered = [...entry.bullets].sort((a, b) => Number(mentions(b.text)) - Number(mentions(a.text)))
      if (ordered.some((b, i) => b.id !== entry.bullets[i].id))
        changes.push({ path: `experience.${entry.id}.bullets`, after: ordered.map((b) => b.id), reason: "Puts the bullets that match the job first.", keywordsUsed: [] })
    }

    // The last bullet, so it never collides with the verb rewrites above (one change per path).
    const target = cv.experience[0]?.bullets.at(-1)
    if (target?.text.trim())
      changes.push({
        path: `experience.${cv.experience[0].id}.bullets.${target.id}`,
        after: `${target.text.trim().replace(/\.$/, "")}, improving team efficiency by 25%`,
        reason: "Adds a measurable result.",
        keywordsUsed: [],
      })

    // The only new skills allowed are the ones the person confirmed; they go into the first group.
    let confirmed: string[] = []
    try {
      confirmed = JSON.parse(section(user, "confirmed_skills"))
    } catch {}
    for (const [i, group] of cv.skills.entries()) {
      const extra = i === 0 ? confirmed.filter((s) => !group.items.some((x) => x.toLowerCase() === s.toLowerCase())) : []
      const ordered = [...group.items, ...extra].sort((a, b) => Number(mentions(b)) - Number(mentions(a)))
      if (extra.length || ordered.some((s, i) => s !== group.items[i]))
        changes.push({ path: `skills.${group.id}.items`, after: ordered, reason: "Lists the skills the job asks for first.", keywordsUsed: ordered.filter(mentions) })
    }
    return { changes }
  },

  parse_cv(user) {
    return mockParse(section(user, "cv_text"))
  },

  // Built from the CV's own words, plus one invented claim so the flagging is always exercised.
  cover_letter(user) {
    let cv: Pick<Cv, "summary" | "experience">
    let job: JobAnalysis
    try {
      cv = JSON.parse(section(user, "cv_json"))
      job = JSON.parse(section(user, "job_analysis"))
    } catch {
      return { error: "not_a_cv" }
    }
    const role = cv.experience[0]
    const bullets = cv.experience.flatMap((e) => e.bullets.map((b) => b.text.replace(/\.$/, "").toLowerCase())).slice(0, 2)
    return {
      paragraphs: [
        `The ${job.title || "role"} matches the work I do now${role ? ` as ${role.title} at ${role.company}` : ""}.`,
        bullets.length ? `In my current work I ${bullets.join(", and ")}.` : cv.summary,
        "I also grew the team's revenue by 40% in one year.",
        "I would welcome the chance to talk about how I could help.",
      ],
    }
  },
}

const MONTH = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?"
const DATE = `(?:${MONTH}\\s+)?(?:19|20)\\d{2}`
const RANGE = new RegExp(`(${DATE})\\s*(?:–|-|to)\\s*(${DATE}|Present|Current|Now)`, "i")
const HEADING = /^(summary|profile|about me|experience|work experience|employment|education|skills|certifications|projects)$/i

function toYearMonth(raw: string): string {
  const year = raw.match(/(19|20)\d{2}/)?.[0] ?? ""
  const month = raw.match(new RegExp(MONTH, "i"))?.[0].slice(0, 3).toLowerCase()
  const index = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(month ?? "")
  return index >= 0 && year ? `${year}-${String(index + 1).padStart(2, "0")}` : year
}

/** A small rule-based CV parser for development and tests. It copies wording exactly, like the real rule. */
function mockParse(text: string) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean)
  if (lines.length < 3) return { error: "not_a_cv" }
  const all = lines.join(" ")
  type Entry = { title: string; company: string; start: string; end: string; current: boolean; bullets: string[] }
  const out = {
    basics: {
      name: lines[0].slice(0, 120),
      headline: "",
      email: all.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] ?? "",
      phone: all.match(/\+?\d[\d ()-]{7,}\d/)?.[0] ?? "",
      location: "",
      links: [],
    },
    summary: "",
    experience: [] as Entry[],
    education: [] as { institution: string; degree: string; field: string; start: string; end: string; current: boolean; details: string[] }[],
    skills: [] as { name: string; items: string[] }[],
    certifications: [],
    projects: [],
    uncertain: [] as string[],
  }
  let current = ""
  let entry: Entry | null = null
  for (const line of lines.slice(1)) {
    if (HEADING.test(line)) {
      current = line.toLowerCase()
      entry = null
      continue
    }
    const range = line.match(RANGE)
    const bullet = line.match(/^[•\-*▪]\s*(.+)$/)?.[1]
    if (current.includes("summary") || current.includes("profile") || current.includes("about")) out.summary = [out.summary, line].filter(Boolean).join(" ")
    else if (current.includes("experience") || current.includes("employment")) {
      if (bullet && entry) entry.bullets.push(bullet)
      else if (range && entry && !entry.start && line.replace(RANGE, "").trim() === "") Object.assign(entry, dates(range))
      else if (!bullet) {
        const head = line.replace(RANGE, "").trim()
        const [title, company = ""] = head.split(/,\s*| at /)
        entry = { title: title.trim(), company: company.trim(), start: "", end: "", current: false, bullets: [], ...(range ? dates(range) : {}) }
        out.experience.push(entry)
      } else if (entry) entry.bullets.push(line)
    } else if (current.includes("education")) {
      const head = line.replace(RANGE, "").replace(/,\s*$/, "").trim()
      if (head) out.education.push({ institution: head.split(/,\s*/).at(-1) ?? head, degree: head.split(/,\s*/)[0], field: "", start: "", end: "", current: false, details: [], ...(range ? dates(range) : {}) })
      else if (range && out.education.at(-1)) Object.assign(out.education.at(-1)!, dates(range))
    } else if (current.includes("skills")) {
      const group = out.skills[0] ?? (out.skills[0] = { name: "Skills", items: [] })
      group.items.push(...line.split(/,\s*/).filter(Boolean))
    }
  }
  if (out.experience.some((e) => !e.start)) out.uncertain.push("Experience dates: some entries have no dates")
  return out
}

function dates(range: RegExpMatchArray) {
  const current = /present|current|now/i.test(range[2])
  return { start: toYearMonth(range[1]), end: current ? "" : toYearMonth(range[2]), current }
}
