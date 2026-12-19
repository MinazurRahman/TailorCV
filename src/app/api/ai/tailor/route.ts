import { applyChanges } from "@/lib/ai/changes"
import { TAILOR_PROMPT } from "@/lib/ai/prompts/tailor"
import { stripHiddenDeep } from "@/lib/ai/sanitize"
import { tailorInputSchema, tailorOutputSchema, type TailorResponse } from "@/lib/ai/schemas"
import { hasTailorableContent } from "@/lib/ai/task-lock"
import { reviewChanges } from "@/lib/ai/validate"
import { buildTxt } from "@/lib/export/txt"
import { buildDocument } from "@/lib/export/document"
import { aiRoute } from "@/lib/security/ai-route"
import { ApiError } from "@/lib/security/errors"
import { BODY_LIMIT_BYTES, MAX_OUTPUT_TOKENS, TEXT_LIMITS } from "@/lib/security/limits"

export const maxDuration = 45

export function POST(request: Request) {
  return aiRoute(request, {
    route: "tailor",
    kind: "ai",
    maxBytes: BODY_LIMIT_BYTES.tailor,
    input: tailorInputSchema,
    async handle(raw, { generate }) {
      const input = stripHiddenDeep(raw)
      if (buildTxt(buildDocument(input.cv)).length > TEXT_LIMITS.cvChars) throw new ApiError("text_too_long")
      if (!hasTailorableContent(input.cv)) throw new ApiError("not_a_cv")

      const out = await generate({
        task: "tailor",
        system: TAILOR_PROMPT.system,
        user: TAILOR_PROMPT.user(input),
        schema: tailorOutputSchema,
        maxOutputTokens: MAX_OUTPUT_TOKENS.tailor,
      })
      if ("error" in out) throw new ApiError("not_a_cv")

      // The server, not the model, decides what "before" was and whether each change adds new facts.
      const { changes, dropped } = reviewChanges(input.cv, out.changes, input.job, input.confirmedExtraSkills)
      const body: TailorResponse = { changes, tailoredCv: applyChanges(input.cv, changes), droppedChanges: dropped }
      return { body }
    },
  })
}
