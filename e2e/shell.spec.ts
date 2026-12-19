import { expect, test } from "@playwright/test"

const pages = [
  ["My CVs", "/cvs"],
  ["Tailor a CV", "/tailor"],
  ["Settings", "/settings"],
  ["Help", "/help"],
] as const

test("every app route renders one h1 inside the shell", async ({ page }) => {
  for (const [title, path] of pages) {
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title)
    await expect(page.locator("h1")).toHaveCount(1)
  }
})

test("navigation works from the keyboard and marks the current page", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "sidebar is desktop only")
  await page.goto("/cvs")
  await page.keyboard.press("Tab") // skip link
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused()
  await page.keyboard.press("Tab") // wordmark
  await page.keyboard.press("Tab")
  await page.keyboard.press("Tab")
  await expect(page.getByRole("link", { name: "Tailor a CV" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/tailor$/)
  await expect(page.getByRole("link", { name: "Tailor a CV" })).toHaveAttribute("aria-current", "page")
})

test("the menu replaces the sidebar on small screens", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "mobile only")
  await page.goto("/cvs")
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden()
  await page.getByRole("button", { name: "Menu" }).click()
  await page.getByRole("dialog").getByRole("link", { name: "Settings" }).click()
  await expect(page).toHaveURL(/\/settings$/)
  await expect(page.getByRole("dialog")).toBeHidden()
})

test("no horizontal scroll at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  for (const path of ["/", "/cvs", "/cvs/example", "/cvs/example/export", "/design-check"]) {
    await page.goto(path)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})
