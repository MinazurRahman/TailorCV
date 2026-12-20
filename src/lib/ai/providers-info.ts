// What each AI provider does with the text we send, in plain words, for the consent dialog and the
// privacy page. Sources and dates are in docs/privacy-notes.md; update both together.

export type ProviderId = "groq" | "gemini" | "openrouter" | "mock"

export type ProviderInfo = { name: string; policyUrl: string | null; terms: string[] }

export const PROVIDER_INFO: Record<ProviderId, ProviderInfo> = {
  groq: {
    name: "Groq",
    policyUrl: "https://console.groq.com/docs/your-data",
    terms: [
      "Groq doesn't use it to train AI models.",
      "Groq doesn't keep it after answering, except that it may keep a copy for up to 30 days to investigate abuse or errors.",
    ],
  },
  gemini: {
    name: "Google Gemini",
    policyUrl: "https://ai.google.dev/gemini-api/terms",
    terms: [
      "On Google's free tier, Google may use it to improve its products, and people at Google may read it.",
      "Google advises not to send personal information on the free tier.",
    ],
  },
  openrouter: {
    name: "OpenRouter",
    policyUrl: "https://openrouter.ai/privacy",
    terms: [
      "OpenRouter doesn't use it to train AI models.",
      "TailorCV only allows AI services that, according to OpenRouter, don't store or train on what you send.",
    ],
  },
  mock: {
    name: "the built-in test service",
    policyUrl: null,
    terms: ["This copy of TailorCV runs in test mode: nothing leaves TailorCV's own server."],
  },
}

export const providerInfo = (id: string | undefined): ProviderInfo & { id: ProviderId } => {
  const key = (id && id in PROVIDER_INFO ? id : "mock") as ProviderId
  return { id: key, ...PROVIDER_INFO[key] }
}
