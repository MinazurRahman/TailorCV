import "server-only"
import { z } from "zod"

// Server configuration, validated once. Secrets never use the NEXT_PUBLIC_ prefix, so Next.js
// never inlines them into the browser bundle (SECURITY.md 4.7).

// Cloudflare's published Turnstile test keys: they always pass and only work outside production.
const TURNSTILE_TEST_SECRET = "1x0000000000000000000000000000000AA"

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  AI_PROVIDER: z.enum(["mock", "gemini", "groq", "openrouter"]).default("mock"),
  AI_DISABLED: z.enum(["0", "1"]).default("0"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().default("llama-3.3-70b-versatile"),
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_MODEL: z.string().default("meta-llama/llama-3.3-70b-instruct:free"),
  SESSION_SECRET: z.string().optional(),
  /** The previous secret, still accepted for verification while rotating. */
  SESSION_SECRET_PREVIOUS: z.string().optional(),
  TURNSTILE_SECRET_KEY: z.string().optional(),
})

export type ServerEnv = z.infer<typeof schema> & { SESSION_SECRET: string; TURNSTILE_SECRET_KEY: string }

let cached: ServerEnv | undefined

/** Throws with a clear message (never the values) when production is missing a required secret. */
export function serverEnv(): ServerEnv {
  if (cached) return cached
  const env = schema.parse(process.env)
  const production = env.NODE_ENV === "production"
  const missing = (name: string) => {
    throw new Error(`Server configuration error: ${name} is not set.`)
  }
  const sessionSecret =
    env.SESSION_SECRET ?? (production ? missing("SESSION_SECRET") : "development-only-session-secret-not-for-production")
  if (production && sessionSecret.length < 32) missing("SESSION_SECRET (at least 32 characters)")
  const turnstileSecret = env.TURNSTILE_SECRET_KEY ?? (production ? missing("TURNSTILE_SECRET_KEY") : TURNSTILE_TEST_SECRET)
  if (production && env.AI_PROVIDER !== "mock") {
    const key = { gemini: env.GEMINI_API_KEY, groq: env.GROQ_API_KEY, openrouter: env.OPENROUTER_API_KEY }[env.AI_PROVIDER]
    if (!key) missing(`the API key for AI_PROVIDER=${env.AI_PROVIDER}`)
  }
  cached = { ...env, SESSION_SECRET: sessionSecret as string, TURNSTILE_SECRET_KEY: turnstileSecret as string }
  return cached
}

/** Tests change process.env between cases. */
export function resetServerEnvForTests() {
  cached = undefined
}
