import { readFileSync } from "node:fs"
import { join } from "node:path"
import { expect, test, type Page } from "@playwright/test"
import { zipBombDocx } from "../src/test/zip"

// TASKS.md Phase 6 and SECURITY.md 6: upload, parse, open in the editor; hostile and unreadable files
// are refused in the browser with a friendly message and a manual-entry fallback.

// Tests that call the AI need Redis in production builds; the file-safety tests run everywhere.
const needsAi = () => test.skip(!!process.env.E2E_PROD && !process.env.UPSTASH_REDIS_REST_URL, "AI routes need Redis in production builds")
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "file handling is the same on every screen size")
  // Consent itself is covered in privacy.spec.ts.
  await page.addInitScript(() => localStorage.setItem("tailorcv:ai-consent", "v1:mock"))
})

const fixture = (name: string) => join(process.cwd(), "e2e", "fixtures", name)

async function upload(page: Page, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  await page.goto("/cvs/import")
  await page.getByLabel("CV file, PDF or DOCX").setInputFiles(file)
}

const alert = (page: Page) => page.getByRole("alert").filter({ hasText: /\w/ })

test("imports a PDF CV into the editor with a review banner", async ({ page }) => {
  needsAi()
  await page.goto("/cvs")
  await page.getByRole("button", { name: "New CV" }).click()
  await page.getByRole("menuitem", { name: /Upload a CV/ }).click()
  await expect(page).toHaveURL(/\/cvs\/import$/)

  await page.getByLabel("CV file, PDF or DOCX").setInputFiles(fixture("cv-single-column.pdf"))
  await expect(page).toHaveURL(/\/cvs\/(?!import)[\w-]+$/, { timeout: 30_000 })
  await expect(page.getByText("Imported from your file. Check each section.")).toBeVisible()
  await expect(page.getByLabel("Full name")).toHaveValue("Jane Doe")
  await expect(page.getByRole("button", { name: /^Experience/ })).toContainText("2 entries")

  // The original wording survives: bullets are copied, not rewritten.
  await page.getByRole("button", { name: /^Experience/ }).click()
  await page.getByRole("button", { name: /^Product designer, Acme Ltd/ }).click()
  await expect(page.getByLabel("Bullets, item 1")).toHaveValue("Led the onboarding redesign with engineering")

  await page.getByRole("button", { name: "I've checked it" }).click()
  await expect(page.getByText("Imported from your file. Check each section.")).toBeHidden()
})

test("a scanned PDF gets the exact guidance, and manual entry still works", async ({ page }) => {
  await upload(page, fixture("cv-scanned.pdf"))
  await expect(alert(page)).toHaveText(
    "The file couldn't be read. Upload a PDF or DOCX that contains selectable text, or enter your details manually."
  )
  await page.getByRole("button", { name: "Enter details manually" }).click()
  await expect(page).toHaveURL(/\/cvs\/(?!import)[\w-]+$/)
  await expect(page.getByLabel("Full name")).toHaveValue("")
})

test("when the text isn't a CV, the extracted text stays visible to copy", async ({ page }) => {
  needsAi()
  await upload(page, fixture("not-a-cv.docx"))
  await expect(alert(page)).toContainText("This doesn't look like a CV.")
  await expect(page.getByLabel("Text read from your file")).toHaveValue(/Mash three ripe bananas/)
  await expect(page.getByRole("button", { name: "Copy text" })).toBeVisible()
})

test("refuses hostile and broken files before reading them, with a friendly message", async ({ page }) => {
  const pdf = readFileSync(fixture("cv-single-column.pdf"))
  const cases: [string, { name: string; mimeType: string; buffer: Buffer }, RegExp][] = [
    ["renamed .exe", { name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.from("MZ\x90\x00 not really a pdf") }, /file type isn't supported/],
    ["truncated PDF", { name: "cv.pdf", mimeType: "application/pdf", buffer: pdf.subarray(0, Math.floor(pdf.length * 0.4)) }, /may be damaged/],
    [
      "oversized file",
      { name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.concat([Buffer.from("%PDF-1.7\n"), Buffer.alloc(6 * 1024 * 1024)]) },
      /larger than 5 MB/,
    ],
    [
      "deeply compressed DOCX",
      { name: "cv.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: zipBombDocx() },
      /too complex to read safely/,
    ],
  ]
  let aiCalls = 0
  page.on("request", (r) => r.url().includes("/api/ai/") && aiCalls++)
  for (const [label, file, message] of cases) {
    await upload(page, file)
    await expect(alert(page), label).toContainText(message)
    await expect(page.getByRole("button", { name: "Enter details manually" })).toBeVisible()
  }
  expect(aiCalls).toBe(0)
})
