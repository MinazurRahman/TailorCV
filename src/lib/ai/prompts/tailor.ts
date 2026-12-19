import { formatDateRange, type Cv } from "@/lib/schema/cv"
import type { JobAnalysis } from "../schemas"
import { DATA_NOT_INSTRUCTIONS, JSON_ONLY, wrapData } from "./shared"

export const TAILOR_PROMPT = {
  version: "tailor/2",
  system: (jsonSchema: string) =>
    [
      "You suggest edits that tailor a person's CV to one job. A person reviews every suggestion before it is used.",
      DATA_NOT_INSTRUCTIONS,
      "The most important rule: never fabricate. You may only reorder, rephrase, condense and emphasise facts that are already in the CV.",
      "- Never invent or add employers, job titles, dates, qualifications, certifications, skills, tools, numbers, percentages, money amounts or achievements.",
      "- Keep every fact and number exactly as written in the CV.",
      '- Never raise the level of involvement or seniority. If the CV says "worked on" or "helped", do not write "led", "owned", "managed" or "spearheaded". Do not add "senior", "expert" or similar unless the CV says it.',
      '- Never add results, impact or outcomes the CV does not state, such as "delivering actionable insights" or "improving efficiency".',
      "- Use a keyword from the job only where the CV already shows it, or where it is in <confirmed_skills>.",
      "- Lead with what is most relevant to the job: reorder bullets within an entry and items within a skill group.",
      "- Bullets are one or two lines and start with a strong verb. The summary is three or four sentences.",
      "You may only use these paths (ids come from the CV JSON):",
      "- summary: new text",
      "- experience.<entryId>.bullets.<bulletId>: new text for one bullet",
      "- experience.<entryId>.bullets: an array of that entry's bullet ids in a new order",
      "- education.<entryId>.details.<detailId>: new text",
      "- projects.<projectId>.description: new text",
      "- projects.<projectId>.bullets.<bulletId>: new text",
      "- skills.<groupId>.items: the group's skills in a new order; you may add only skills from <confirmed_skills>",
      "Never change titles, company or school names, dates, locations or contact details.",
      "Give each change a short reason the person will read, and list the job keywords it uses.",
      "Suggest only changes that improve the match. Fewer good changes are better than many small ones.",
      '- If the CV section does not contain a CV, reply with {"error": "not_a_cv"}.',
      JSON_ONLY,
      `The JSON object must match this JSON Schema:\n${jsonSchema}`,
    ].join("\n"),
  user: (input: { cv: Cv; job: JobAnalysis; confirmedExtraSkills: string[] }) =>
    [
      wrapData("cv_json", JSON.stringify(cvForModel(input.cv), null, 1)),
      wrapData("job_analysis", JSON.stringify(input.job, null, 1)),
      wrapData("confirmed_skills", JSON.stringify(input.confirmedExtraSkills)),
    ].join("\n\n"),
} as const

/**
 * Data minimisation: the model gets what tailoring needs and nothing else. Contact details,
 * links and metadata never leave the server.
 */
export function cvForModel(cv: Cv) {
  return {
    headline: cv.basics.headline,
    summary: cv.summary,
    experience: cv.experience.map((e) => ({
      id: e.id,
      title: e.title,
      company: e.company,
      dates: formatDateRange(e),
      bullets: e.bullets.map((b) => ({ id: b.id, text: b.text })),
    })),
    education: cv.education.map((e) => ({
      id: e.id,
      institution: e.institution,
      degree: e.degree,
      field: e.field,
      dates: formatDateRange(e),
      details: e.details.map((d) => ({ id: d.id, text: d.text })),
    })),
    skills: cv.skills.map((g) => ({ id: g.id, name: g.name, items: g.items.map((s) => s.trim()).filter(Boolean) })),
    certifications: cv.certifications.map((c) => ({ name: c.name, issuer: c.issuer })),
    projects: cv.projects.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      bullets: p.bullets.map((b) => ({ id: b.id, text: b.text })),
    })),
  }
}
