import { expect, it } from "vitest"
import { cn } from "./utils"

it("keeps custom font sizes separate from text colours", () => {
  expect(cn("text-body text-on-primary", "text-small")).toBe("text-on-primary text-small")
})

it("merges custom radii", () => {
  expect(cn("rounded-control", "rounded-panel")).toBe("rounded-panel")
})
