import { readFile } from "node:fs/promises"
import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

// TASKS.md Phase 5 acceptance: with the mock provider, paste a job, analyze, review, accept some
// changes, reject some, export. Rejected and unreviewed changes must not appear in the export,
// the original CV must be unchanged, and the match score is shown before and after.

test.skip(!!process.env.E2E_PROD && !process.env.UPSTASH_REDIS_REST_URL, "AI routes need Redis in production builds")
test.describe.configure({ mode: "serial" })

const SOURCE_ID = "e2e-source-cv"
const now = "2026-12-01T10:00:00.000Z"
const sourceCv = {
  meta: { id: SOURCE_ID, name: "Main CV", createdAt: now, updatedAt: now, templateId: "classic", paperSize: "a4" },
  basics: {
    name: "Jane Doe",
    headline: "Product designer",
    email: "jane@example.com",
    phone: "+44 7700 900123",
    location: "Leeds, UK",
    links: [],
    // The photo must stay in the browser; the tailor request is checked for it below.
    photo: "data:image/jpeg;base64,/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2Q==",
  },
  summary: "Product designer with eight years of experience in B2B software.",
  experience: [
    {
      id: "exp1",
      company: "Acme Ltd",
      title: "Product designer",
      location: "Leeds",
      start: "2021-03",
      end: "",
      current: true,
      bullets: [
        { id: "b1", text: "Worked on the onboarding redesign with engineering" },
        { id: "b2", text: "Ran weekly user research sessions" },
        { id: "b3", text: "Made a Figma component library for the team" },
      ],
    },
  ],
  education: [],
  skills: [{ id: "s1", name: "Design", items: ["Sketch", "Prototyping", "Figma", "User research"] }],
  certifications: [],
  projects: [],
}

const JOB =
  "We are looking for a senior product designer to join our growing team. You will lead the redesign of our onboarding flow " +
  "and work closely with engineers. Requirements: 5 years of experience in product design, strong Figma skills, user research " +
  "and prototyping. Experience with Jira and SQL. Nice to have: design systems and accessibility. Benefits include hybrid working."

async function seed(page: Page) {
  await page.goto("/cvs")
  await page.evaluate(
    ([key, cv]) => {
      localStorage.clear()
      localStorage.setItem(key, JSON.stringify({ state: { cvs: { [cv.meta.id]: cv } }, version: 2 }))
      // Consent itself is covered in privacy.spec.ts.
      localStorage.setItem("tailorcv:ai-consent", "v1:mock")
    },
    ["tailorcv:cvs", sourceCv] as const
  )
}

test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "the flow runs once, on desktop"))

test("tailor a CV: analyze, review, accept some, reject some, export", async ({ page }) => {
  await seed(page)
  await page.goto("/tailor")
  await expect(page.getByLabel("CV to tailor")).toHaveValue(SOURCE_ID)

  await page.getByLabel("Job description").fill(JOB)
  await page.getByRole("button", { name: "Analyze job description" }).click()
  await expect(page.getByRole("heading", { name: "Requirements" })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText("Senior product designer", { exact: true })).toBeVisible()

  // Score before tailoring, with matched keywords marked on the paper.
  const score = page.locator("#match-heading + p")
  await expect(score).toHaveText(/^\d+ out of 100$/)
  const before = Number((await score.textContent())!.split(" ")[0])
  await expect(page.getByRole("article", { name: /CV preview/ }).locator("mark").first()).toBeVisible()

  await page.getByRole("checkbox", { name: /I have this: Jira/ }).check()
  const tailorBodies: string[] = []
  page.on("request", (r) => r.url().endsWith("/api/ai/tailor") && tailorBodies.push(r.postData() ?? ""))
  await page.getByRole("button", { name: "Suggest changes" }).click()
  const counter = page.getByText(/\d+ accepted, \d+ rejected, \d+ to review/)
  await expect(counter).toBeVisible({ timeout: 30_000 })
  expect(tailorBodies.length).toBeGreaterThan(0)
  for (const body of tailorBodies) expect(body).not.toContain("data:image")
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
  expect(axe.violations.map((v) => v.id), "review screen").toEqual([])

  // Accept all never includes the flagged change (the mock invents "25%").
  await page.getByRole("button", { name: "Accept all" }).click()
  const flagged = page.getByRole("listitem").filter({ hasText: "Flagged: check this before accepting" })
  await expect(flagged.getByText("To review")).toBeVisible()

  // Reject the bullet reorder, and rewrite one bullet in my own words.
  const order = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /bullet order$/ }) })
  await order.getByRole("button", { name: "Undo" }).click()
  await order.getByRole("button", { name: "Reject" }).click()
  const bullet1 = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /bullet 1$/ }) })
  await bullet1.getByRole("button", { name: "Edit" }).click()
  await bullet1.getByLabel("Your version").fill("Led the onboarding redesign with engineering")
  await bullet1.getByRole("button", { name: "Save edit" }).click()
  await expect(bullet1.getByText("Accepted with your edit")).toBeVisible()
  await expect(counter).toHaveText(/1 rejected, 1 to review/)

  // The confirmed skill (Jira) was added, so the score after is higher, and shown next to the score before.
  await expect(score).toHaveText(new RegExp(`^${before} before, now →(\\d+) out of 100$`))
  const after = Number((await score.textContent())!.match(/→(\d+)/)![1])
  expect(after).toBeGreaterThan(before)

  await page.getByRole("button", { name: "Save tailored CV" }).click()
  await expect(page.getByText(/^Saved as Main CV for Senior product designer/)).toBeVisible()

  await page.getByRole("radio", { name: /^Plain text/ }).check()
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download plain text" }).click()])
  const text = await readFile(await download.path(), "utf8")
  // Accepted (and edited) changes are in; the rejected reorder and the unreviewed flagged change are not.
  expect(text).toContain(
    ["- Led the onboarding redesign with engineering", "- Ran weekly user research sessions", "- Made a Figma component library for the team"].join("\n")
  )
  expect(text).not.toContain("25%")
  expect(text).toMatch(/^Design: .*Jira/m)

  // The original CV is untouched and the new one is listed with its score.
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("tailorcv:cvs")!).state.cvs)
  expect(stored["e2e-source-cv"].experience[0].bullets[0].text).toBe("Worked on the onboarding redesign with engineering")
  expect(Object.keys(stored)).toHaveLength(2)
  await page.goto("/cvs")
  const row = page.getByRole("row", { name: /Main CV for Senior product designer/ })
  await expect(row).toContainText(/\d+$/)
})

test("asks the person to wait, with a countdown, after too many requests", async ({ page }) => {
  await seed(page)
  await page.goto("/tailor")
  await page.getByLabel("Job description").fill(JOB)
  const analyze = page.getByRole("button", { name: /^Analyze/ })
  // Next.js renders its own empty role="alert" route announcer; ours is the one with text.
  const notice = page.getByRole("alert").filter({ hasText: /\w/ })
  test.setTimeout(120_000)
  let limited = false
  page.on("response", (r) => {
    if (r.url().endsWith("/api/ai/analyze-job") && r.status() === 429) limited = true
  })
  for (let i = 0; i < 8 && !limited; i++) {
    await analyze.click()
    // The progress list shows while a request (including the bot check) is running.
    await expect(page.getByText("Analyzing the job")).toBeHidden({ timeout: 30_000 })
  }
  expect(limited).toBe(true)
  await expect(notice).toContainText("You've made several requests in a short time.")
  await expect(notice).toContainText(/You can try again in \d+ seconds?\./)
  await expect(analyze).toBeDisabled()
})
