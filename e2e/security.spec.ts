import { expect, test } from "@playwright/test"

// SECURITY.md sections 4 and 7: headers on the main routes, the app works under the CSP,
// and AI routes refuse requests that skipped the bot check.

const PROD = !!process.env.E2E_PROD
const PAGES = ["/", "/cvs", "/tailor", "/settings", "/help"]

test("pages send a nonce-based CSP and the other security headers", async ({ request }) => {
  for (const path of PAGES) {
    const res = await request.get(path)
    const h = res.headers()
    const csp = h["content-security-policy"]
    expect(csp, path).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/)
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("base-uri 'none'")
    expect(h["x-content-type-options"]).toBe("nosniff")
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin")
    expect(h["permissions-policy"]).toContain("camera=()")
    expect(h["cross-origin-opener-policy"]).toBe("same-origin")
    expect(h["x-frame-options"]).toBe("DENY")
    expect(h["x-powered-by"]).toBeUndefined()
    if (PROD) expect(h["strict-transport-security"]).toContain("max-age=63072000")
    // A fresh nonce on every request.
    const again = (await request.get(path)).headers()["content-security-policy"]
    expect(again).not.toBe(csp)
  }
})

test("every script tag carries the request's nonce", async ({ page }) => {
  test.skip(!PROD, "dev tooling injects its own scripts at runtime; checked against a production build")
  const res = await page.goto("/cvs")
  const nonce = res!.headers()["content-security-policy"].match(/'nonce-([^']+)'/)![1]
  const scripts = await page.locator("script").evaluateAll((els) => els.map((s) => (s as HTMLScriptElement).nonce))
  expect(scripts.length).toBeGreaterThan(0)
  for (const n of scripts) expect(n).toBe(nonce)
})

test("the app runs under the CSP without violations", async ({ page }, info) => {
  test.skip(!PROD || info.project.name !== "desktop", "dev mode adds devtools styles; checked against a production build")
  const errors: string[] = []
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  for (const path of PAGES) {
    await page.goto(path)
    await page.waitForLoadState("networkidle")
  }
  expect(errors).toEqual([])
})

test("AI routes refuse requests without the bot-check cookie, and API responses are not cached", async ({ request, baseURL }) => {
  const res = await request.post("/api/ai/analyze-job", {
    data: { jobText: "x" },
    headers: { origin: baseURL! },
  })
  expect(res.status()).toBe(401)
  expect((await res.json()).error.code).toBe("verification_required")
  expect(res.headers()["cache-control"]).toBe("no-store")

  const wrongOrigin = await request.post("/api/ai/analyze-job", { data: { jobText: "x" }, headers: { origin: "https://evil.example" } })
  expect(wrongOrigin.status()).toBe(403)

  expect((await request.get("/api/ai/analyze-job")).status()).toBe(405)
})
