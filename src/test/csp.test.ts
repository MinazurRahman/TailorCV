import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { buildCsp, SONNER_STYLE_HASH } from "@/proxy"

describe("Content Security Policy", () => {
  const prod = buildCsp("abc123", false)
  const directive = (name: string) => prod.split("; ").find((d) => d.startsWith(`${name} `))

  it("has the SECURITY.md 4.1 directives", () => {
    expect(directive("default-src")).toBe("default-src 'self'")
    expect(directive("script-src")).toContain("'nonce-abc123'")
    expect(directive("script-src")).not.toMatch(/'unsafe-(inline|eval)'/)
    expect(directive("object-src")).toBe("object-src 'none'")
    expect(directive("base-uri")).toBe("base-uri 'none'")
    expect(directive("frame-ancestors")).toBe("frame-ancestors 'none'")
    expect(directive("form-action")).toBe("form-action 'self'")
    expect(directive("img-src")).toBe("img-src 'self' data: blob:")
    expect(directive("connect-src")).toBe("connect-src 'self' data: https://challenges.cloudflare.com")
  })

  it("allows WebAssembly compilation for the PDF engine, but never JavaScript eval in production", () => {
    expect(directive("script-src")).toContain("'wasm-unsafe-eval'")
    expect(directive("script-src")).not.toContain("'unsafe-eval'")
  })

  it("allows only eval in development, for React's error overlay", () => {
    expect(buildCsp("n", true)).toContain("'unsafe-eval'")
    expect(prod).not.toContain("'unsafe-eval'")
  })

  // Sonner injects its CSS with a <style> tag and has no nonce option. The CSP allows that exact
  // CSS by hash. If an upgrade changes the CSS, this test fails: update SONNER_STYLE_HASH in proxy.ts.
  it("allows the installed Sonner version's injected CSS by hash", () => {
    const source = readFileSync(join(process.cwd(), "node_modules/sonner/dist/index.mjs"), "utf8")
    const literal = source.match(/__insertCSS\("((?:[^"\\]|\\.)*)"\)/)?.[1]
    expect(literal, "Sonner no longer injects CSS this way; revisit the CSP hash").toBeDefined()
    const css = JSON.parse(`"${literal}"`) as string
    const hash = `sha256-${createHash("sha256").update(css).digest("base64")}`
    expect(SONNER_STYLE_HASH).toBe(hash)
    expect(directive("style-src")).toContain(`'${hash}'`)
  })
})
