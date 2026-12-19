import "server-only"
import { serverEnv } from "@/lib/env"
import type { AiProvider } from "@/lib/ai/provider"
import { geminiProvider } from "@/lib/ai/providers/gemini"
import { mockProvider } from "@/lib/ai/providers/mock"
import { groqProvider, openRouterProvider } from "@/lib/ai/providers/openai-compatible"
import { getStore, type GuardStore } from "./store"
import { verifyTurnstile, type TurnstileVerifier } from "./turnstile"

// Route handlers get their collaborators here so tests can swap in doubles without network calls.

export type Deps = { store: GuardStore; provider: AiProvider; verifyTurnstile: TurnstileVerifier }

let overrides: Partial<Deps> = {}

export function selectProvider(): AiProvider {
  const env = serverEnv()
  switch (env.AI_PROVIDER) {
    case "gemini":
      return geminiProvider(env.GEMINI_API_KEY ?? "", env.GEMINI_MODEL)
    case "groq":
      return groqProvider(env.GROQ_API_KEY ?? "", env.GROQ_MODEL)
    case "openrouter":
      return openRouterProvider(env.OPENROUTER_API_KEY ?? "", env.OPENROUTER_MODEL)
    default:
      return mockProvider
  }
}

export function deps(): Deps {
  return {
    store: overrides.store ?? getStore(),
    provider: overrides.provider ?? selectProvider(),
    verifyTurnstile: overrides.verifyTurnstile ?? verifyTurnstile,
  }
}

export function setDepsForTests(next: Partial<Deps>) {
  overrides = next
}
