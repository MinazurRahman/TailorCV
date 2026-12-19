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
    const lines = section(user, "cv_text").split("\n").map((l) => l.trim()).filter(Boolean)
    if (lines.length < 3) return { error: "not_a_cv" }
    const email = lines.join(" ").match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] ?? ""
    return {
      basics: { name: lines[0].slice(0, 120), headline: "", email, phone: "", location: "", links: [] },
      summary: "",
      experience: [],
      education: [],
      skills: [],
      certifications: [],
      projects: [],
      uncertain: ["Every section: the mock provider only reads the name and email"],
    }
  },
}
