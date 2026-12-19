import { defineConfig, devices } from "@playwright/test"

// E2E_PROD=1 runs against a production build (the real CSP, no dev tooling). CI uses it.
const prod = !!process.env.E2E_PROD
const port = prod ? 3100 : 3000

export default defineConfig({
  testDir: "e2e",
  // Next dev spawns a worker per dynamic route; on Windows, parallel runs can exhaust process
  // resources (worker exit 0xC0000142), so local runs go one at a time.
  workers: process.env.CI ? undefined : 1,
  // The dev server compiles each route on first visit, which can take longer than the 5 s default.
  expect: { timeout: 10_000 },
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: {
    command: prod ? `npm run build && npx next start -p ${port}` : "npm run dev",
    url: `http://localhost:${port}/cvs`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    // E2E never calls real services: mock AI, Cloudflare's always-pass Turnstile test keys, and
    // (in dev) the in-memory limiter instead of the shared Redis.
    env: {
      AI_PROVIDER: "mock",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
      TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
    },
  },
})
