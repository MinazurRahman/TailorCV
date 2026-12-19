import { NextResponse, type NextRequest } from "next/server"

// Content Security Policy with a fresh nonce per request (SECURITY.md 4.1). Next.js reads the
// nonce from the request's CSP header and adds it to its own scripts. Turnstile is the only
// third-party origin. The other security headers are set for every route in next.config.ts.

const TURNSTILE = "https://challenges.cloudflare.com"

/** Hash of the CSS that Sonner (toasts) injects at runtime; it has no nonce option. Checked by src/test/csp.test.ts. */
export const SONNER_STYLE_HASH = "sha256-StEaX+se6YS7pqjzrzMIA0KaX9zF/8zAhvQXZAe5epY="

// Sonner appends its <style> while still empty, then fills it; the empty state needs this hash. Empty CSS does nothing.
const EMPTY_STYLE_HASH = "sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU="

export function buildCsp(nonce: string, dev: boolean) {
  return [
    "default-src 'self'",
    // 'strict-dynamic' lets nonce'd scripts load their chunks; the Turnstile host covers older browsers.
    // The PDF builder's layout engine is WebAssembly, loaded from a data: URL. 'wasm-unsafe-eval' allows
    // compiling WebAssembly only, never JavaScript eval. It applies site-wide because a document keeps
    // its CSP across client-side navigation (editor to export page).
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${TURNSTILE} 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}' '${SONNER_STYLE_HASH}' '${EMPTY_STYLE_HASH}'`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // data: lets the page read data: URLs it already holds (the PDF engine); it can't send anything out.
    `connect-src 'self' data: ${TURNSTILE}${dev ? " ws:" : ""}`,
    `frame-src ${TURNSTILE}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ")
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64")
  const csp = buildCsp(nonce, process.env.NODE_ENV === "development")
  const headers = new Headers(request.headers)
  headers.set("x-nonce", nonce)
  headers.set("Content-Security-Policy", csp)
  const response = NextResponse.next({ request: { headers } })
  response.headers.set("Content-Security-Policy", csp)
  return response
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|fonts/).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
}
