import { createHash } from "node:crypto"
import { ANALYZE_JOB_PROMPT } from "@/lib/ai/prompts/analyze-job"
import { stripHidden } from "@/lib/ai/sanitize"
import { analyzeJobInputSchema, jobAnalysisOutputSchema, type JobAnalysis } from "@/lib/ai/schemas"
import { looksLikeJobDescription } from "@/lib/ai/task-lock"
import { aiRoute } from "@/lib/security/ai-route"
import { ApiError } from "@/lib/security/errors"
import { ANALYZE_CACHE_TTL_SECONDS, BODY_LIMIT_BYTES, MAX_OUTPUT_TOKENS } from "@/lib/security/limits"

export const maxDuration = 45

export function POST(request: Request) {
  return aiRoute(request, {
    route: "analyze-job",
    kind: "ai",
    maxBytes: BODY_LIMIT_BYTES.analyzeJob,
    input: analyzeJobInputSchema,
    async handle(raw, { generate, store, providerName }) {
      const input = { jobText: stripHidden(raw.jobText).trim(), title: raw.title && stripHidden(raw.title), company: raw.company && stripHidden(raw.company) }
      if (!looksLikeJobDescription(input.jobText)) throw new ApiError("not_a_job")

      // Cache key is a hash: the job text itself is never stored, and the result holds no personal data.
      const cacheKey = `analyze:${providerName}:${ANALYZE_JOB_PROMPT.version}:${createHash("sha256").update(JSON.stringify(input)).digest("hex")}`
      const hit = await store.getCached<JobAnalysis>(cacheKey)
      if (hit) return { body: hit, cached: true }

      const out = await generate({
        task: "analyze_job",
        system: ANALYZE_JOB_PROMPT.system,
        user: ANALYZE_JOB_PROMPT.user(input),
        schema: jobAnalysisOutputSchema,
        maxOutputTokens: MAX_OUTPUT_TOKENS.analyzeJob,
      })
      if ("error" in out) throw new ApiError("not_a_job")
      const analysis: JobAnalysis = { ...out, company: out.company ?? input.company ?? undefined }
      await store.setCached(cacheKey, analysis, ANALYZE_CACHE_TTL_SECONDS)
      return { body: analysis }
    },
  })
}
