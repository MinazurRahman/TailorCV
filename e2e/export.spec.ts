import { readFile } from "node:fs/promises"
import { expect, test } from "@playwright/test"
import mammoth from "mammoth"

test("preview follows the CV, and the exported DOCX contains the same text", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "preview and options are side by side on desktop")
  await page.goto("/cvs")
  await page.getByRole("button", { name: "New CV" }).click()
  await page.getByRole("menuitem", { name: /Start from scratch/ }).click()

  await page.getByLabel("Full name").fill("Ana Łukasz")
  await page.getByLabel("Email").fill("ana@example.com")
  await page.getByRole("button", { name: /^Experience/ }).click()
  await page.getByRole("button", { name: "Add experience" }).click()
  await page.getByLabel("Job title").fill("Data analyst")
  await page.getByLabel("Company").fill("Northwind")
  await page.getByRole("button", { name: "Add bullet" }).click()
  await page.keyboard.type("Built weekly sales dashboards")

  const preview = page.getByRole("article", { name: /CV preview, page 1/ })
  await expect(preview.getByText("Ana Łukasz")).toBeVisible()
  await expect(preview.getByRole("heading", { name: "Experience" })).toBeVisible()
  await expect(preview.getByRole("listitem")).toHaveText("•Built weekly sales dashboards")

  await page.getByRole("link", { name: "Export" }).click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Export Untitled CV")

  // Missing phone shows as a specific, fixable warning.
  await expect(page.getByText("Add a phone number in Basic information.")).toBeVisible()

  await page.getByRole("radio", { name: /^Compact/ }).check()
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download DOCX" }).click()])
  expect(download.suggestedFilename()).toBe("Ana-Łukasz-CV.docx")
  const { value } = await mammoth.extractRawText({ buffer: await readFile(await download.path()) })
  expect(value).toContain("Ana Łukasz")
  expect(value).toContain("Data analyst, Northwind")
  expect(value).toContain("Built weekly sales dashboards")
  await expect(page.getByText("DOCX downloaded")).toBeVisible()
})
