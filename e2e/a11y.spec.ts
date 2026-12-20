import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

// TASKS.md Phase 8.2: automated WCAG 2.2 AA checks on every screen. axe finds roughly a third of
// issues; the keyboard tests in the other specs cover operation.

async function expectNoAxeViolations(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    label
  ).toEqual([])
}

// A real CV, so the editor, export and tailor screens show their full UI rather than empty states.
const cv = {
  meta: { id: "a11y", name: "Main CV", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", templateId: "classic", paperSize: "a4" },
  basics: { name: "Jane Doe", headline: "Product designer", email: "jane@example.com", phone: "", location: "Leeds, UK", links: [] },
  summary: "Product designer with eight years of experience.",
  experience: [{ id: "e1", company: "Acme Ltd", title: "Product designer", location: "", start: "2021-03", end: "", current: true, bullets: [{ id: "b1", text: "Worked on the onboarding redesign" }] }],
  education: [],
  skills: [{ id: "s1", name: "Design", items: ["Figma", "Prototyping"] }],
  certifications: [],
  projects: [],
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript((seed) => {
    localStorage.setItem("tailorcv:cvs", JSON.stringify({ state: { cvs: { [seed.meta.id]: seed } }, version: 2 }))
    localStorage.removeItem("tailorcv:ai-consent")
  }, cv)
})

const routes = ["/", "/privacy", "/cvs", "/cvs/a11y", "/cvs/a11y/export", "/cvs/import", "/cvs/a11y/cover-letter", "/tailor", "/applications", "/settings", "/help", "/not-a-page"]

for (const path of routes) {
  test(`no axe violations on ${path}`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await expectNoAxeViolations(page, path)
  })
}

test("no axe violations with the AI consent dialog open", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "same on every screen size")
  await page.goto("/tailor")
  await page
    .getByLabel("Job description")
    .fill("We are hiring a product designer. Requirements: 5 years of experience with Figma, user research and prototyping. ".repeat(2))
  await page.getByRole("button", { name: "Analyze job description" }).click()
  const dialog = page.getByRole("dialog", { name: "Before you use AI features" })
  await expect(dialog).toBeVisible()
  // Mid-fade the button is partly transparent, which axe reads as low contrast; scan the settled dialog.
  await dialog.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)))
  await expectNoAxeViolations(page, "consent dialog")
})
