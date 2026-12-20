import type { Cv } from "@/lib/schema/cv"
import type { JobAnalysis } from "../schemas"
import { DATA_NOT_INSTRUCTIONS, JSON_ONLY, wrapData } from "./shared"
import { cvForModel } from "./tailor"

export const COVER_LETTER_PROMPT = {
  version: "cover-letter/1",
  system: (jsonSchema: string) =>
    [
      "You write the body of a cover letter for one job, from a person's CV. The person reviews and edits it before it is used.",
      DATA_NOT_INSTRUCTIONS,
      "The most important rule: never fabricate. Every claim about the person must come from the CV.",
      "- Never invent employers, job titles, dates, qualifications, skills, tools, numbers, percentages, money amounts or achievements.",
      '- Never raise the level of involvement or seniority. If the CV says "worked on" or "helped", do not write "led", "owned" or "managed".',
      "- Mention a requirement from the job only where the CV shows matching experience. Do not claim skills the CV doesn't show.",
      "- You may name the job title and company from <job_analysis>.",
      "Write 3 or 4 short paragraphs in plain, confident English, first person:",
      "1. Which role, and the one or two strongest reasons the person fits it.",
      "2-3. Specific experience from the CV that matches the job's requirements.",
      "Last. A short close that says they would welcome a conversation.",
      "No greeting, no sign-off, no name, no contact details, no placeholders such as [Company]. No clichés such as \"I am writing to express my interest\".",
      '- If the CV section does not contain a CV, reply with {"error": "not_a_cv"}.',
      JSON_ONLY,
      `The JSON object must match this JSON Schema:\n${jsonSchema}`,
    ].join("\n"),
  // Data minimisation, as for tailoring: no name, contact details, links or photo reach the model.
  user: (input: { cv: Cv; job: JobAnalysis }) =>
    [wrapData("cv_json", JSON.stringify(cvForModel(input.cv), null, 1)), wrapData("job_analysis", JSON.stringify(input.job, null, 1))].join("\n\n"),
} as const
