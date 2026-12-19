// pdf.js ships no types for its worker entry. Importing it sets up the in-thread ("fake") worker.
declare module "pdfjs-dist/build/pdf.worker.mjs" {
  export const WorkerMessageHandler: unknown
}
