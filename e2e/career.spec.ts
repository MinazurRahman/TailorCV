import { readFile } from "node:fs/promises"
import { expect, test, type Page } from "@playwright/test"

// The bullet coach, the Applications board and cover letters (mock AI provider).

const now = "2026-12-01T10:00:00.000Z"
const job = {
  title: "Senior product designer",
  company: "Northwind",
  seniority: "senior",
  requiredSkills: ["Figma", "User research"],
  preferredSkills: ["Prototyping"],
  responsibilities: ["Redesign onboarding"],
  keywords: ["Figma", "User research", "Prototyping"],
  tools: ["Figma"],
  softSkills: [],
}
const tailoredCv = {
  meta: {
    id: "tailored-1",
    name: "Main CV for Senior product designer at Northwind",
    createdAt: now,
    updatedAt: now,
    templateId: "classic",
    paperSize: "a4",
    targetJob: { title: job.title, company: job.company, match: 72, sourceCvId: "main", analysis: job },
  },
  basics: { name: "Jane Doe", headline: "Product designer", email: "jane@example.com", phone: "", location: "Leeds, UK", links: [] },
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
        { id: "b1", text: "Ran weekly user research sessions" },
        { id: "b2", text: "Made a Figma component library for the team" },
      ],
    },
  ],
  education: [],
  skills: [{ id: "s1", name: "Design", items: ["Figma", "Prototyping", "User research"] }],
  certifications: [],
  projects: [],
}

async function seed(page: Page) {
  await page.goto("/cvs")
  await page.evaluate((cv) => {
    localStorage.clear()
    localStorage.setItem("tailorcv:cvs", JSON.stringify({ state: { cvs: { [cv.meta.id]: cv } }, version: 2 }))
    localStorage.setItem("tailorcv:ai-consent", "v1:mock")
  }, tailoredCv)
}

test("the bullet coach flags weak bullets and keeps gentle tips to the bullet being edited", async ({ page }) => {
  await seed(page)
  await page.goto("/cvs/tailored-1")
  await page.getByRole("button", { name: /^Experience/ }).click()
  await page.getByRole("button", { name: /^Product designer, Acme Ltd/ }).click()

  const bullet = page.getByLabel("Bullets, item 1")
  await bullet.fill("Responsible for my team's weekly reports")
  await expect(page.getByText('Starts with "Responsible for".', { exact: false })).toBeVisible()
  await expect(page.getByText(/leave out "I", "my" and "we"/)).toBeVisible()
  await expect(page.getByText(/No number yet/)).toBeVisible()
  await expect(bullet).toHaveAttribute("aria-describedby", /tips/)

  // Moving to another bullet moves the gentle tip with it; the real problems stay until they're fixed.
  await page.getByLabel("Bullets, item 2").focus()
  await expect(page.getByText(/No number yet/).first()).toBeVisible() // now shown for bullet 2
  await bullet.fill("Wrote 4 weekly reports for the design team")
  await expect(page.getByText(/Starts with "Responsible for"/)).toBeHidden()
})

test("tracks an application through the board", async ({ page }) => {
  await seed(page)
  await page.goto("/applications")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Applications")
  const column = (name: string) => page.getByRole("region", { name: new RegExp(`^${name}`) })
  const card = (name: string) => column(name).getByRole("listitem").filter({ hasText: "Senior product designer at Northwind" })

  await expect(card("Not applied yet")).toBeVisible()
  await card("Not applied yet").getByLabel(/^Status for/).selectOption("interview")
  await expect(card("Interview")).toBeVisible()
  await expect(card("Interview")).toContainText("Applied") // moving on fills in today's date

  await card("Interview").getByRole("button", { name: /^Details for/ }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Job post link").fill("javascript:alert(1)")
  await dialog.getByRole("button", { name: "Save application" }).click()
  await expect(dialog.getByText("Enter a web address like jobs.example.com/123.")).toBeVisible()
  await dialog.getByLabel("Job post link").fill("jobs.northwind.example/42")
  await dialog.getByLabel("Notes").fill("Second interview on Friday with the design lead")
  await dialog.getByRole("button", { name: "Save application" }).click()

  await page.reload()
  await expect(card("Interview")).toContainText("Second interview on Friday")
  await expect(card("Interview").getByRole("link", { name: /Job post/ })).toHaveAttribute("href", "https://jobs.northwind.example/42")
})

test("writes a cover letter, flags an unsupported claim, and downloads it with the person's name", async ({ page }, info) => {
  test.skip(!!process.env.E2E_PROD && !process.env.UPSTASH_REDIS_REST_URL, "AI routes need Redis in production builds")
  test.skip(info.project.name !== "desktop", "the flow runs once, on desktop")
  await seed(page)
  const sent: string[] = []
  page.on("request", (r) => r.url().endsWith("/api/ai/cover-letter") && sent.push(r.postData() ?? ""))

  await page.goto("/cvs/tailored-1/cover-letter")
  await page.getByRole("button", { name: "Write cover letter" }).click()
  await expect(page.getByLabel("Paragraph 1")).toBeVisible({ timeout: 30_000 })
  expect(sent.join("")).not.toContain("data:image")

  // The mock invents "40%"; the flag goes away once the sentence is fixed.
  const flagged = page.getByText(`Adds "40%", which isn't in your CV.`)
  await expect(flagged).toBeVisible()
  await page.getByLabel("Paragraph 3").fill("I also built a Figma component library for the team.")
  await expect(flagged).toBeHidden()

  // The preview and the file carry the greeting and sign-off; the model never saw the name.
  const paper = page.getByRole("article", { name: /CV preview/ }).first()
  await expect(paper).toContainText("Dear hiring manager,")
  await expect(paper).toContainText("Kind regards,")
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download Plain text" }).click()])
  expect(download.suggestedFilename()).toBe("Jane-Doe-Cover-Letter.txt")
  const text = await readFile((await download.path())!, "utf8")
  expect(text).toContain("Dear hiring manager,")
  expect(text).toContain("I also built a Figma component library for the team.")
  expect(text.trimEnd().endsWith("Jane Doe")).toBe(true)
})
