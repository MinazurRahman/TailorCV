import { expect, test } from "@playwright/test"

const pages = [
  ["My CVs", "/cvs"],
  ["Tailor a CV", "/tailor"],
  ["Applications", "/applications"],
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

// TASKS.md Phase 8.3: 360, 768 and 1024 wide, and 200% zoom (a 1280px window at 200% is 640 CSS px).
// 1440 and 390 are the two projects' own viewports, covered by every other test.
for (const width of [360, 640, 768, 1024]) {
  test(`no horizontal scroll at ${width}px`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "the width is set explicitly")
    await page.setViewportSize({ width, height: 800 })
    // A real CV, so the editor and export screens are measured with content, not the "not found" page.
    await page.addInitScript(() => {
      const at = "2026-12-01T10:00:00.000Z"
      const cv = {
        meta: { id: "example", name: "Main CV", createdAt: at, updatedAt: at, templateId: "classic", paperSize: "a4" },
        basics: { name: "Jane Doe", headline: "Product designer", email: "jane.doe.with.a.long.address@example.com", phone: "", location: "Leeds, UK", links: [] },
        summary: "Product designer with eight years of experience.",
        experience: [{ id: "e1", company: "Acme Ltd", title: "Product designer", location: "", start: "2021-03", end: "", current: true, bullets: [{ id: "b1", text: "Worked on the onboarding redesign" }] }],
        education: [],
        skills: [],
        certifications: [],
        projects: [],
      }
      localStorage.setItem("tailorcv:cvs", JSON.stringify({ state: { cvs: { example: cv } }, version: 2 }))
    })
    for (const path of ["/", "/privacy", "/cvs", "/cvs/example", "/cvs/example/export", "/cvs/import", "/cvs/example/cover-letter", "/tailor", "/applications", "/settings", "/help", "/design-check"]) {
      await page.goto(path)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, path).toBeLessThanOrEqual(0)
      // A sheet wider than its pane must scroll, not be cut off on the left where scrolling can't reach.
      if (width >= 1024 && path.endsWith("/export")) await page.locator("article").first().waitFor()
      const clipped = await page.evaluate(() =>
        [...document.querySelectorAll("article")].some((a) => {
          const pane = a.closest(".overflow-auto")
          return !!pane && a.getBoundingClientRect().left < pane.getBoundingClientRect().left
        })
      )
      expect(clipped, `${path}: paper clipped on the left`).toBe(false)
    }
  })
}

test("the theme follows the device until toggled, and the choice survives a reload", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "same on every screen size")
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme)

  await page.emulateMedia({ colorScheme: "dark" })
  await page.goto("/")
  await page.evaluate(() => localStorage.removeItem("tailorcv:theme"))
  await page.reload()
  expect(await theme()).toBe("dark")

  await page.getByRole("button", { name: "Switch to light mode" }).click()
  expect(await theme()).toBe("light")
  await page.reload()
  // Set by the head script before the page draws, so it's already right on load.
  expect(await theme()).toBe("light")

  await page.goto("/cvs")
  await page.getByRole("button", { name: "Dark mode", exact: true }).click() // the sidebar shows a text label
  expect(await theme()).toBe("dark")
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe("rgb(255, 255, 255)")
})
