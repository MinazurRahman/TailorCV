import { DATA_NOT_INSTRUCTIONS, JSON_ONLY, wrapData } from "./shared"

export const PARSE_CV_PROMPT = {
  version: "parse-cv/2",
  system: (jsonSchema: string) =>
    [
      "You turn the text of a CV into structured JSON for a CV editor.",
      DATA_NOT_INSTRUCTIONS,
      "Rules:",
      "- Structure only. Copy every bullet and sentence exactly as written; do not rephrase, shorten or improve anything.",
      "- Never add information that is not in the text. Leave a field empty when it is missing.",
      '- Dates are "YYYY-MM" when a month is given, otherwise "YYYY". Set current to true when the text says present, current or now.',
      "- Put each bullet point or achievement line in bullets (or details for education).",
      '- skills is a list of groups, each with a name and its items. If the CV lists skills without group names, use one group named "Skills" with every skill in items.',
      "- In uncertain, list fields you were unsure about in plain words, for example \"Experience 2 dates\".",
      '- If the text is not a CV, reply with {"error": "not_a_cv"}.',
      JSON_ONLY,
      `The JSON object must match this JSON Schema:\n${jsonSchema}`,
    ].join("\n"),
  user: (input: { text: string }) => wrapData("cv_text", input.text),
} as const
