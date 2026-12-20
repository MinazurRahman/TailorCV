import { providerFailure, type AiProvider } from "../provider"

type Options = { headers?: Record<string, string>; body?: Record<string, unknown> }

/** Groq and OpenRouter both speak the OpenAI chat completions format with JSON mode. */
function openAiCompatible(name: string, endpoint: string, apiKey: string, model: string, options: Options = {}): AiProvider {
  return {
    name,
    async complete({ system, user, maxOutputTokens, signal }) {
      let res: Response
      try {
        res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}`, ...options.headers },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: system },
              { role: "user", content: user },
            ],
            response_format: { type: "json_object" },
            max_tokens: maxOutputTokens,
            temperature: 0.2,
            ...options.body,
          }),
          signal,
        })
      } catch (cause) {
        throw providerFailure(cause, signal)
      }
      if (!res.ok) throw providerFailure(null, signal, res.status)
      const data = (await res.json().catch(() => null)) as { choices?: { message?: { content?: string } }[] } | null
      return data?.choices?.[0]?.message?.content ?? ""
    },
  }
}

export const groqProvider = (apiKey: string, model: string) =>
  openAiCompatible("groq", "https://api.groq.com/openai/v1/chat/completions", apiKey, model)

// SECURITY.md 2.5: route only to upstream providers that, per OpenRouter, don't store or train on prompts.
export const openRouterProvider = (apiKey: string, model: string) =>
  openAiCompatible("openrouter", "https://openrouter.ai/api/v1/chat/completions", apiKey, model, {
    headers: { "X-Title": "TailorCV" },
    body: { provider: { data_collection: "deny" } },
  })
