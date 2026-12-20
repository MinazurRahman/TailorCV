import { expect, test, type Locator, type Page } from "@playwright/test"

async function newCvFromScratch(page: Page) {
  await page.goto("/cvs")
  await page.getByRole("button", { name: "New CV" }).click()
  await page.getByRole("menuitem", { name: /Start from scratch/ }).click()
  await expect(page).toHaveURL(/\/cvs\/[\w-]+$/)
}

async function openSection(page: Page, name: string) {
  const trigger = page.getByRole("button", { name: new RegExp(`^${name}`) })
  if ((await trigger.getAttribute("aria-expanded")) !== "true") await trigger.click()
}

/** The open accordion panel for a section; field labels repeat across sections, so tests scope to one. */
const section = (page: Page, name: string) => page.getByRole("region", { name: new RegExp(`^${name}`) })

async function pickDate(scope: Locator, label: string, month: string, year: string) {
  if (month) await scope.getByLabel(`${label}, month`).selectOption({ label: month })
  await scope.getByLabel(`${label}, year`).selectOption(year)
}

test("build a CV from scratch, reload, and find it intact", async ({ page }) => {
  await newCvFromScratch(page)
  // Filtered by text: Next's dev indicator also uses role="status" ("Rendering...") on a cold start.
  await expect(page.getByRole("status").filter({ hasText: "Saved in this browser" })).toBeVisible()

  await page.getByLabel("Full name").fill("Jane Doe")
  await page.getByLabel("Email").fill("jane@example.com")
  await page.getByLabel("Headline").fill("Product designer")
  await page.getByRole("button", { name: "Add link" }).click()
  await page.getByLabel("Link 1 name").fill("LinkedIn")
  await page.getByLabel("Link 1 address").fill("linkedin.com/in/jane")

  await openSection(page, "Summary")
  await page.getByRole("textbox", { name: "Summary" }).fill("Designer with eight years of product experience.")

  await openSection(page, "Experience")
  await page.getByRole("button", { name: "Add experience" }).click()
  await expect(page.getByLabel("Job title")).toBeFocused()
  await page.getByLabel("Job title").fill("Product designer")
  await page.getByLabel("Company").fill("Acme Ltd")
  await pickDate(section(page, "Experience"), "Start date", "Mar", "2021")
  await page.getByRole("switch", { name: "I currently work here" }).click()
  await page.getByRole("button", { name: "Add bullet" }).click()
  await page.keyboard.type("Led the onboarding redesign")
  await page.keyboard.press("Enter")
  await page.keyboard.type("Ran weekly user research")

  await openSection(page, "Education")
  await page.getByRole("button", { name: "Add education" }).click()
  await page.getByLabel("School or university").fill("University of Leeds")
  await pickDate(section(page, "Education"), "Start date", "", "2012")
  await pickDate(section(page, "Education"), "End date", "", "2015")

  await openSection(page, "Skills")
  await page.getByRole("button", { name: "Add skill group" }).click()
  await page.getByLabel("Group name").fill("Design tools")
  await page.getByLabel("Skills", { exact: true }).fill("Figma, Prototyping")

  await page.reload()

  await expect(page.getByLabel("Full name")).toHaveValue("Jane Doe")
  await expect(page.getByLabel("Link 1 address")).toHaveValue("linkedin.com/in/jane")
  await openSection(page, "Experience")
  // Scoped to the editor: the paper preview shows the same text.
  await expect(section(page, "Experience").getByText("Product designer, Acme Ltd")).toBeVisible()
  await expect(section(page, "Experience").getByText("Mar 2021 – Present")).toBeVisible()
  await page.getByRole("button", { name: /^Product designer, Acme Ltd/ }).click()
  await expect(page.getByLabel("Bullets, item 1")).toHaveValue("Led the onboarding redesign")
  await expect(page.getByLabel("Bullets, item 2")).toHaveValue("Ran weekly user research")
  await openSection(page, "Education")
  await expect(section(page, "Education").getByText("2012 – 2015")).toBeVisible()
  await openSection(page, "Skills")
  await expect(section(page, "Skills").getByText("2 skills")).toBeVisible()

  await page.goto("/cvs")
  await expect(page.getByRole("link", { name: "Untitled CV" })).toBeVisible()
})

test("shows a clear message when the end date is before the start date", async ({ page }) => {
  await newCvFromScratch(page)
  await openSection(page, "Experience")
  await page.getByRole("button", { name: "Add experience" }).click()
  const experience = section(page, "Experience")
  await pickDate(experience, "Start date", "May", "2022")
  await pickDate(experience, "End date", "Jan", "2021")
  await expect(page.getByText("The end date is before the start date. Choose a later end date.")).toBeVisible()
  await expect(page.getByLabel("End date, year")).toHaveAttribute("aria-invalid", "true")
  await pickDate(experience, "End date", "Jan", "2023")
  await expect(page.getByText(/before the start date/)).toBeHidden()
})

test("bullets reorder with the keyboard", async ({ page }) => {
  await newCvFromScratch(page)
  await openSection(page, "Experience")
  await page.getByRole("button", { name: "Add experience" }).click()
  await page.getByRole("button", { name: "Add bullet" }).click()
  await page.keyboard.type("First")
  await page.keyboard.press("Enter")
  await page.keyboard.type("Second")

  // dnd-kit measures item positions a frame after pickup, so the first arrow press can land
  // before that; repeating it is harmless because the last position is a no-op.
  const announcer = page.locator('[id^="DndLiveRegion"]').filter({ hasText: /./ })
  await page.getByRole("button", { name: "Reorder bullet 1" }).focus()
  await page.keyboard.press("Space")
  await expect(announcer).toHaveText("Picked up bullet 1, position 1 of 2.")
  await expect(async () => {
    await page.keyboard.press("ArrowDown")
    await expect(announcer).toHaveText("bullet 1 moved to position 2 of 2.", { timeout: 500 })
  }).toPass()
  await page.keyboard.press("Space")
  await expect(announcer).toHaveText("bullet 1 dropped at position 2 of 2.")

  await expect(page.getByLabel("Bullets, item 1")).toHaveValue("Second")
  await expect(page.getByLabel("Bullets, item 2")).toHaveValue("First")
})

test("rename, duplicate, delete and undo from My CVs", async ({ page }) => {
  await newCvFromScratch(page)
  await page.goto("/cvs")

  await page.getByRole("button", { name: "Actions for Untitled CV" }).click()
  await page.getByRole("menuitem", { name: "Rename" }).click()
  await page.getByLabel("CV name").fill("Main CV")
  await page.getByRole("button", { name: "Save name" }).click()
  await expect(page.getByRole("link", { name: "Main CV" })).toBeVisible()

  await page.getByRole("button", { name: "Actions for Main CV" }).click()
  await page.getByRole("menuitem", { name: "Duplicate" }).click()
  await expect(page.getByRole("link", { name: "Main CV (copy)" })).toBeVisible()

  await page.getByRole("button", { name: "Actions for Main CV (copy)" }).click()
  await page.getByRole("menuitem", { name: "Delete" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Delete CV" }).click()
  await expect(page.getByRole("link", { name: "Main CV (copy)" })).toBeHidden()
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(page.getByRole("link", { name: "Main CV (copy)" })).toBeVisible()
})

test("an unknown CV id explains where CVs are stored", async ({ page }) => {
  await page.goto("/cvs/not-a-real-id")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("CV not found")
  await expect(page.getByRole("link", { name: "Go to My CVs" })).toBeVisible()
})

test("adds a photo for the Profile template, and project links appear as links on the paper", async ({ page }) => {
  await newCvFromScratch(page)
  await page.getByLabel("Full name").fill("Jane Doe")

  // An 8×8 JPEG; the app crops and re-encodes it in the browser.
  const jpeg = Buffer.from(
    "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABQb/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCEApgr/9k=",
    "base64"
  )
  await page.getByLabel("Photo, JPEG, PNG or WebP").setInputFiles({ name: "me.jpg", mimeType: "image/jpeg", buffer: jpeg })
  await expect(page.getByRole("img", { name: "Your photo" })).toBeVisible()
  await expect(page.getByText("Your current template doesn't show the photo.")).toBeVisible()
  await page.getByRole("button", { name: "Use the Profile template" }).click()

  await openSection(page, "Projects")
  await page.getByRole("button", { name: "Add project" }).click()
  await page.getByLabel("Project name").fill("Trip planner")
  await page.getByLabel("Code link").fill("github.com/jane/trips")

  // Small screens show the paper in a Preview tab.
  const showPaper = async () => {
    const tab = page.getByRole("button", { name: "Preview", exact: true })
    if (await tab.isVisible()) await tab.click()
    return page.getByRole("article", { name: /CV preview/ }).first()
  }
  const paper = await showPaper()
  await expect(paper.getByRole("img", { name: "Profile photo" })).toBeVisible()
  await expect(paper.getByRole("link", { name: "github.com/jane/trips" })).toHaveAttribute("href", "https://github.com/jane/trips")

  await page.reload()
  await expect(page.getByLabel("Full name")).toHaveValue("Jane Doe")
  await expect((await showPaper()).getByRole("img", { name: "Profile photo" })).toBeVisible()
})
