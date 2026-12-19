import { providerFailure, type AiProvider } from "../provider"

/** Google Gemini via the REST API, in JSON mode. No tools, no grounding, no browsing (SECURITY.md 5.1). */
export function geminiProvider(apiKey: string, model: string): AiProvider {
  return {
    name: "gemini",
    async complete({ system, user, maxOutputTokens, signal }) {
      let res: Response
      try {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: user }] }],
            generationConfig: { responseMimeType: "application/json", maxOutputTokens, temperature: 0.2 },
          }),
          signal,
        })
      } catch (cause) {
        throw providerFailure(cause, signal)
      }
      if (!res.ok) throw providerFailure(null, signal, res.status)
      const data = (await res.json().catch(() => null)) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[]
      } | null
      // An empty, blocked or truncated answer fails JSON validation, and generateJson asks once more.
      return data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? ""
    },
  }
}
