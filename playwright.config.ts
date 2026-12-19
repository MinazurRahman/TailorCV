import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: "e2e",
  // Next dev spawns a worker per dynamic route; on Windows, parallel runs can exhaust process
  // resources (worker exit 0xC0000142), so local runs go one at a time.
  workers: process.env.CI ? undefined : 1,
  use: { baseURL: "http://localhost:3000" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: { command: "npm run dev", url: "http://localhost:3000", reuseExistingServer: true },
})
