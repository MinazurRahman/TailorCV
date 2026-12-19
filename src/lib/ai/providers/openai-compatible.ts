import { providerFailure, type AiProvider } from "../provider"

/** Groq and OpenRouter both speak the OpenAI chat completions format with JSON mode. */
function openAiCompatible(name: string, endpoint: string, apiKey: string, model: string, extraHeaders: Record<string, string> = {}): AiProvider {
  return {
    name,
    async complete({ system, user, maxOutputTokens, signal }) {
      let res: Response
      try {
        res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}`, ...extraHeaders },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: system },
              { role: "user", content: user },
            ],
            response_format: { type: "json_object" },
            max_tokens: maxOutputTokens,
            temperature: 0.2,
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

export const openRouterProvider = (apiKey: string, model: string) =>
  openAiCompatible("openrouter", "https://openrouter.ai/api/v1/chat/completions", apiKey, model, { "X-Title": "TailorCV" })
