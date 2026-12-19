import { stripHidden } from "@/lib/ai/sanitize"
import { TEXT_LIMITS } from "@/lib/security/limits"
import { checkFile, hasEnoughText, ParseError, type ParseErrorCode } from "./file-check"
import type { ExtractRequest, ExtractResponse } from "./extract.worker"

export const EXTRACT_TIMEOUT_MS = 10_000

export type ExtractResult = { ok: true; text: string } | { ok: false; code: ParseErrorCode; text?: string }

/**
 * Reads a CV file in this browser and returns its text. The file is checked before it is read,
 * extracted in a Web Worker that is terminated after 10 seconds, and never sent anywhere.
 * Hidden characters are stripped from the text (SECURITY.md 5.6).
 */
export async function extractCvText(file: File): Promise<ExtractResult> {
  let kind
  try {
    kind = checkFile(file.name, file.size, new Uint8Array(await file.slice(0, 8).arrayBuffer()))
  } catch (error) {
    return { ok: false, code: error instanceof ParseError ? error.code : "unreadable" }
  }
  const data = await file.arrayBuffer()

  const response = await new Promise<ExtractResponse>((resolve) => {
    const worker = new Worker(new URL("./extract.worker.ts", import.meta.url), { type: "module" })
    const finish = (r: ExtractResponse) => {
      clearTimeout(timer)
      worker.terminate()
      resolve(r)
    }
    const timer = setTimeout(() => finish({ ok: false, code: "timeout" }), EXTRACT_TIMEOUT_MS)
    // Ignore anything that isn't our reply: the bundler's worker bootstrap can post its own messages.
    worker.onmessage = (event: MessageEvent<unknown>) => {
      const data = event.data as Partial<ExtractResponse> | null
      if (data && typeof data === "object" && typeof data.ok === "boolean") finish(data as ExtractResponse)
    }
    worker.onerror = () => finish({ ok: false, code: "unreadable" })
    const request: ExtractRequest = { kind, data }
    worker.postMessage(request, [data])
  })

  if (!response.ok) return response
  const text = stripHidden(response.text).replace(/[ \t]+\n/g, "\n").trim()
  if (!hasEnoughText(text)) return { ok: false, code: "no_text", text }
  if (text.length > TEXT_LIMITS.cvChars) return { ok: false, code: "too_long", text }
  return { ok: true, text }
}
