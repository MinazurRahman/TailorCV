import { DATA_NOT_INSTRUCTIONS, JSON_ONLY, wrapData } from "./shared"

export const ANALYZE_JOB_PROMPT = {
  version: "analyze-job/1",
  system: (jsonSchema: string) =>
    [
      "You extract the requirements from a job description for a CV tailoring tool.",
      DATA_NOT_INSTRUCTIONS,
      "Rules:",
      "- Use the job description's own wording. Do not add requirements it does not state.",
      "- Skills, tools and keywords are short terms of one to four words, without duplicates.",
      "- requiredSkills are stated as required or essential; preferredSkills are nice to have, preferred or a plus.",
      "- tools are named software, platforms, languages or frameworks.",
      "- seniority is one of: entry, mid, senior, lead, executive, unspecified.",
      '- If the text is not a job description, reply with {"error": "not_a_job"}.',
      JSON_ONLY,
      `The JSON object must match this JSON Schema:\n${jsonSchema}`,
    ].join("\n"),
  user: (input: { jobText: string; title?: string; company?: string }) =>
    [
      input.title ? wrapData("job_title_hint", input.title) : "",
      input.company ? wrapData("company_hint", input.company) : "",
      wrapData("job_description", input.jobText),
    ]
      .filter(Boolean)
      .join("\n\n"),
} as const
