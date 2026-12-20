import { readFile } from "node:fs/promises"
import { expect, test } from "@playwright/test"

// TASKS.md Phase 7 and SECURITY.md 2: consent before the first AI action, data export and deletion,
// and the public pages.

const JOB =
  "We are looking for a senior product designer to join our team. You will lead the onboarding redesign with engineers. " +
  "Requirements: 5 years of experience with Figma, user research and prototyping. You will present findings to stakeholders " +
  "and improve the design system. Benefits include hybrid working and a learning budget."

const seedCv = {
  meta: { id: "cv1", name: "Main CV", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", templateId: "classic", paperSize: "a4" },
  basics: { name: "Jane Doe", headline: "", email: "jane@example.com", phone: "", location: "", links: [] },
  summary: "Product designer with eight years of experience.",
  experience: [{ id: "e1", company: "Acme Ltd", title: "Product designer", location: "", start: "2021-03", end: "", current: true, bullets: [{ id: "b1", text: "Worked on the onboarding redesign" }] }],
  education: [],
  skills: [],
  certifications: [],
  projects: [],
}

test.describe("AI consent", () => {
  test.skip(!!process.env.E2E_PROD && !process.env.UPSTASH_REDIS_REST_URL, "AI routes need Redis in production builds")
  test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "same on every screen size"))

  test("asks before the first AI action, sends nothing on cancel, and can be remembered", async ({ page }) => {
    await page.goto("/cvs")
    await page.evaluate((cv) => {
      localStorage.clear()
      sessionStorage.clear()
      localStorage.setItem("tailorcv:cvs", JSON.stringify({ state: { cvs: { cv1: cv } }, version: 2 }))
    }, seedCv)
    let aiCalls = 0
    page.on("request", (r) => r.url().includes("/api/") && aiCalls++)

    await page.goto("/tailor")
    await page.getByLabel("Job description").fill(JOB)
    await page.getByRole("button", { name: "Analyze job description" }).click()
    const dialog = page.getByRole("dialog", { name: "Before you use AI features" })
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText("The job description you paste.")
    await expect(dialog).toContainText("Your name, contact details, links and photo are left out.")
    await dialog.getByRole("button", { name: "Cancel" }).click()
    await expect(dialog).toBeHidden()
    expect(aiCalls).toBe(0)

    // Keyboard only: tick "Don't show again" and agree.
    await page.getByRole("button", { name: "Analyze job description" }).click()
    await expect(dialog).toBeVisible()
    await dialog.getByRole("checkbox", { name: /Don't show this again/ }).focus()
    await page.keyboard.press("Space")
    await dialog.getByRole("button", { name: "Agree and continue" }).focus()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("heading", { name: "Requirements" })).toBeVisible({ timeout: 30_000 })

    await page.reload()
    await page.getByRole("button", { name: "Analyze again" }).click()
    await expect(page.getByText("Analyzing the job")).toBeHidden({ timeout: 30_000 })
    await expect(dialog).toBeHidden()

    // Withdrawing in Settings asks again next time.
    await page.goto("/settings")
    await page.getByRole("button", { name: "Ask before using AI again" }).click()
    await page.goto("/tailor")
    await page.getByRole("button", { name: "Analyze again" }).click()
    await expect(dialog).toBeVisible()
  })
})

test("Settings exports all data, then deletes it all after confirmation", async ({ page }) => {
  await page.goto("/cvs")
  await page.evaluate((cv) => {
    localStorage.clear()
    localStorage.setItem("tailorcv:cvs", JSON.stringify({ state: { cvs: { cv1: cv } }, version: 2 }))
    localStorage.setItem("tailorcv:ai-consent", "v1:mock")
  }, seedCv)
  await page.goto("/settings")
  await expect(page.getByText("They are not encrypted")).toBeVisible()
  await expect(page.getByText("1 CV stored in this browser.")).toBeVisible()

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export all my data" }).click()])
  const data = JSON.parse(await readFile(await download.path(), "utf8"))
  expect(data.cvs[0].basics.name).toBe("Jane Doe")

  const main = page.locator("#main")
  await main.getByRole("button", { name: "Delete all my data" }).click()
  const dialog = page.getByRole("dialog", { name: "Delete all your data?" })
  await dialog.getByRole("button", { name: "Keep my data" }).click()
  await expect(page.getByText("1 CV stored in this browser.")).toBeVisible()

  await expect(dialog).toBeHidden()
  await main.getByRole("button", { name: "Delete all my data" }).click()
  await dialog.getByRole("button", { name: "Delete all my data" }).click()
  await expect(page.getByText("0 CVs stored in this browser.")).toBeVisible()
  const left = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter((k) => k.startsWith("tailorcv:")))
  expect(left).toEqual([])
  await page.goto("/cvs")
  await expect(page.getByText("Your CVs are stored in this browser. Create one to get started.")).toBeVisible()
})

test("landing, privacy, 404, robots and sitemap", async ({ page, request }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tailor your CV to each job without rewriting it by hand.")
  await expect(page.getByRole("heading", { name: "How it works" })).toBeVisible()
  await page.getByRole("link", { name: "See how it works" }).click()
  await expect(page).toHaveURL(/#how-it-works$/)
  await page.getByRole("link", { name: "Tailor my CV" }).click()
  await expect(page).toHaveURL(/\/tailor$/)

  await page.goto("/privacy")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy")
  await expect(page.getByRole("heading", { name: /^What .* does with it$/ })).toBeVisible()

  const missing = await page.goto("/no-such-page")
  expect(missing!.status()).toBe(404)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page doesn't exist")

  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /api/")
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/privacy</loc>")
  expect((await request.get("/opengraph-image")).headers()["content-type"]).toBe("image/png")
})
