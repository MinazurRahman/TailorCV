import { describe, expect, it } from "vitest"
import { highlightPattern } from "./paper-block"

describe("highlightPattern", () => {
  const split = (text: string, terms: string[]) => text.split(highlightPattern(terms)!).filter((_, i) => i % 2 === 1)

  it("marks whole terms case-insensitively, including simple plural and verb forms", () => {
    expect(split("Led Figma redesigns and prototyping with figma.", ["Figma", "prototype", "redesign"])).toEqual(["Figma", "redesigns", "figma"])
  })

  it("prefers the longest term and treats regex characters literally", () => {
    expect(split("Built C++ tools for user research teams", ["user", "user research", "C++"])).toEqual(["C++", "user research"])
  })

  it("does not match inside other words, and returns null with no terms", () => {
    expect(split("Javascript and Java", ["Java"])).toEqual(["Java"])
    expect(highlightPattern([])).toBeNull()
  })
})
