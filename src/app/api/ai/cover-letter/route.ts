import { COVER_LETTER_PROMPT } from "@/lib/ai/prompts/cover-letter"
import { stripHiddenDeep } from "@/lib/ai/sanitize"
import { coverLetterInputSchema, coverLetterOutputSchema, type CoverLetterResponse } from "@/lib/ai/schemas"
import { hasTailorableContent } from "@/lib/ai/task-lock"
import { letterFlags } from "@/lib/ai/validate"
import { buildTxt } from "@/lib/export/txt"
import { buildDocument } from "@/lib/export/document"
import { aiRoute } from "@/lib/security/ai-route"
import { ApiError } from "@/lib/security/errors"
import { BODY_LIMIT_BYTES, MAX_OUTPUT_TOKENS, TEXT_LIMITS } from "@/lib/security/limits"

export const maxDuration = 45

export function POST(request: Request) {
  return aiRoute(request, {
    route: "cover-letter",
    kind: "ai",
    maxBytes: BODY_LIMIT_BYTES.coverLetter,
    input: coverLetterInputSchema,
    async handle(raw, { generate }) {
      const input = stripHiddenDeep(raw)
      if (buildTxt(buildDocument(input.cv)).length > TEXT_LIMITS.cvChars) throw new ApiError("text_too_long")
      if (!hasTailorableContent(input.cv)) throw new ApiError("not_a_cv")

      const out = await generate({
        task: "cover_letter",
        system: COVER_LETTER_PROMPT.system,
        user: COVER_LETTER_PROMPT.user(input),
        schema: coverLetterOutputSchema,
        maxOutputTokens: MAX_OUTPUT_TOKENS.coverLetter,
      })
      if ("error" in out) throw new ApiError("not_a_cv")

      // The server checks every paragraph for claims the CV doesn't support; the person sees why.
      const body: CoverLetterResponse = {
        paragraphs: out.paragraphs.map((text) => {
          const clean = text.replace(/\s+/g, " ").trim()
          return { text: clean, flags: letterFlags(input.cv, input.job, clean) }
        }),
      }
      return { body }
    },
  })
}
