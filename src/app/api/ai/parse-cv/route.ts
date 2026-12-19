import { PARSE_CV_PROMPT } from "@/lib/ai/prompts/parse-cv"
import { stripHidden } from "@/lib/ai/sanitize"
import { parseCvInputSchema, parsedCvOutputSchema, type ParseCvResponse } from "@/lib/ai/schemas"
import { looksLikeCvText } from "@/lib/ai/task-lock"
import { cvSchema, emptyCv, newId } from "@/lib/schema/cv"
import { aiRoute } from "@/lib/security/ai-route"
import { ApiError } from "@/lib/security/errors"
import { BODY_LIMIT_BYTES, MAX_OUTPUT_TOKENS } from "@/lib/security/limits"

export const maxDuration = 45

/** Structures extracted CV text (the file itself never leaves the browser). The editor UI arrives in Phase 6. */
export function POST(request: Request) {
  return aiRoute(request, {
    route: "parse-cv",
    kind: "parse",
    maxBytes: BODY_LIMIT_BYTES.parseCv,
    input: parseCvInputSchema,
    async handle(raw, { generate }) {
      const text = stripHidden(raw.text).trim()
      if (!looksLikeCvText(text)) throw new ApiError("not_a_cv")
      const out = await generate({
        task: "parse_cv",
        system: PARSE_CV_PROMPT.system,
        user: PARSE_CV_PROMPT.user({ text }),
        schema: parsedCvOutputSchema,
        maxOutputTokens: MAX_OUTPUT_TOKENS.parseCv,
      })
      if ("error" in out) throw new ApiError("not_a_cv")

      const lines = (items: string[]) => items.map((t) => ({ id: newId(), text: t })).filter((l) => l.text.trim())
      const base = emptyCv(out.basics.name.trim() ? `${out.basics.name.trim()} (imported)` : "Imported CV")
      const cv = cvSchema.parse({
        ...base,
        basics: { ...out.basics, links: out.basics.links.map((l) => ({ id: newId(), ...l })) },
        summary: out.summary,
        experience: out.experience.map((e) => ({ id: newId(), ...e, bullets: lines(e.bullets) })),
        education: out.education.map((e) => ({ id: newId(), ...e, details: lines(e.details) })),
        skills: out.skills.map((g) => ({ id: newId(), ...g })),
        certifications: out.certifications.map((c) => ({ id: newId(), ...c })),
        projects: out.projects.map((p) => ({ id: newId(), ...p, bullets: lines(p.bullets) })),
      })
      const body: ParseCvResponse = { cv, uncertain: out.uncertain }
      return { body }
    },
  })
}
