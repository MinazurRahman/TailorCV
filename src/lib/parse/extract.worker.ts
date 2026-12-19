/// <reference lib="webworker" />
import mammoth from "mammoth"
import * as pdfjs from "pdfjs-dist"
import { docxToText } from "./docx-text"
import { ParseError, type FileKind, type ParseErrorCode } from "./file-check"
import { pdfToText } from "./pdf-text"

// Runs in a Web Worker so a hostile or huge file can't freeze the page; the caller terminates it
// after 10 seconds (SECURITY.md 6). pdf.js runs inside this worker ("fake worker"), so nothing
// else is spawned and terminating this worker stops everything.

export type ExtractRequest = { kind: FileKind; data: ArrayBuffer }
export type ExtractResponse = { ok: true; text: string } | { ok: false; code: ParseErrorCode }

const scope = globalThis as unknown as DedicatedWorkerGlobalScope & { pdfjsWorker?: unknown }

scope.onmessage = async (event: MessageEvent<ExtractRequest>) => {
  const { kind, data } = event.data
  let reply: ExtractResponse
  try {
    const bytes = new Uint8Array(data)
    if (kind === "pdf") {
      scope.pdfjsWorker ??= await import("pdfjs-dist/build/pdf.worker.mjs")
      reply = { ok: true, text: await pdfToText(pdfjs, bytes) }
    } else {
      reply = { ok: true, text: await docxToText(mammoth, bytes) }
    }
  } catch (error) {
    reply = { ok: false, code: error instanceof ParseError ? error.code : "unreadable" }
  }
  scope.postMessage(reply)
}
