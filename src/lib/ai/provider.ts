import { z } from "zod"

export type AiTask = "analyze_job" | "tailor" | "parse_cv" | "cover_letter"

export type ProviderRequest = {
  task: AiTask
  system: string
  user: string
  maxOutputTokens: number
  signal: AbortSignal
}

/** One adapter per AI service. It returns the model's raw text; generateJson does the rest. */
export interface AiProvider {
  name: string
  complete(request: ProviderRequest): Promise<string>
}

/**
 * - unavailable: the service failed (429, 5xx, network); counts towards the circuit breaker
 * - rejected: the service refused the request (bad key, bad model name); a configuration problem
 * - timeout, aborted: our 30-second limit, or the browser went away
 * - invalid_output: no usable JSON after one repair attempt
 */
export type AiErrorCode = "unavailable" | "rejected" | "timeout" | "aborted" | "invalid_output"

export class AiError extends Error {
  constructor(readonly code: AiErrorCode) {
    super(code)
  }
}

/** Maps a fetch failure or HTTP status to an AiError. Never includes the response body. */
export function providerFailure(cause: unknown, signal: AbortSignal, status?: number): AiError {
  if (status !== undefined) return new AiError(status === 429 || status >= 500 ? "unavailable" : "rejected")
  if (signal.aborted) return new AiError(signal.reason instanceof DOMException && signal.reason.name === "TimeoutError" ? "timeout" : "aborted")
  return new AiError(cause instanceof AiError ? cause.code : "unavailable")
}

export function jsonSchemaText(schema: z.ZodType) {
  return JSON.stringify(z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }))
}

function parseJsonText(text: string): unknown {
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")
  return JSON.parse(trimmed)
}

/**
 * Asks for JSON, validates it against the schema, and retries once with a repair instruction
 * (SECURITY.md 5.2). The repair note lists only field paths, never content.
 */
export async function generateJson<T>(
  provider: AiProvider,
  request: Omit<ProviderRequest, "system"> & { system: (jsonSchema: string) => string; schema: z.ZodType<T> }
): Promise<T> {
  const { schema, system, ...rest } = request
  const systemText = system(jsonSchemaText(schema))
  let user = rest.user
  for (let attempt = 0; attempt < 2; attempt++) {
    const text = await provider.complete({ ...rest, system: systemText, user })
    let problem: string
    try {
      const parsed = schema.safeParse(parseJsonText(text))
      if (parsed.success) return parsed.data
      problem = `These fields did not match the schema: ${[...new Set(parsed.error.issues.map((i) => i.path.join(".") || "(root)"))].slice(0, 10).join(", ")}.`
    } catch {
      problem = "It was not valid JSON."
    }
    user = `${rest.user}\n\nYour previous reply could not be used. ${problem} Reply again with only a JSON object that matches the schema.`
  }
  throw new AiError("invalid_output")
}
