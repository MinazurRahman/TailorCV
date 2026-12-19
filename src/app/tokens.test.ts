import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

// Reads the real tokens from globals.css and checks design.md's contrast floor in both themes.
const css = readFileSync(join(__dirname, "globals.css"), "utf8")

function tokens(block: string) {
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]))
}

const light = tokens(css.slice(0, css.indexOf("@media (prefers-color-scheme: dark)")))
const dark = { ...light, ...tokens(css.slice(css.indexOf("@media (prefers-color-scheme: dark)"), css.indexOf("@theme"))) }

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// [foreground, background, minimum ratio]
const pairs: [string, string, number][] = [
  ["ink", "surface", 4.5],
  ["ink", "canvas", 4.5],
  ["ink-muted", "surface", 4.5],
  ["ink-muted", "canvas", 4.5],
  ["ink-muted", "surface-sunken", 4.5],
  ["ink", "primary-soft", 4.5],
  ["primary", "surface", 4.5],
  ["on-primary", "primary", 4.5],
  ["on-primary", "primary-hover", 4.5],
  ["success", "success-soft", 4.5],
  ["warning", "warning-soft", 4.5],
  ["danger", "danger-soft", 4.5],
  ["danger", "surface", 4.5],
  ["line-strong", "surface", 3],
  ["primary", "canvas", 3],
  ["paper-ink", "mark", 4.5],
]

describe.each([
  ["light", light],
  ["dark", dark],
])("%s theme contrast", (_, t) => {
  it.each(pairs)("%s on %s ≥ %d:1", (fg, bg, min) => {
    expect(t[fg], `missing token ${fg}`).toBeDefined()
    expect(t[bg], `missing token ${bg}`).toBeDefined()
    expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(min)
  })
})

it("has no gradients anywhere in the stylesheet", () => {
  expect(css).not.toMatch(/gradient\(/)
})
