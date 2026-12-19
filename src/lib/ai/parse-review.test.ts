import { describe, expect, it } from "vitest"
import { rewordedLines, tidySkillGroups, type ParsedCv } from "./parse-review"

describe("tidySkillGroups", () => {
  it("folds skills returned as empty groups into one Skills group (seen with a real model)", () => {
    expect(tidySkillGroups([{ name: "Figma", items: [] }, { name: "Prototyping", items: [] }])).toEqual([{ name: "Skills", items: ["Figma", "Prototyping"] }])
  })

  it("keeps real groups and adds loose skills to an existing Skills group", () => {
    expect(
      tidySkillGroups([
        { name: "Tools", items: ["Figma"] },
        { name: "Skills", items: ["Research"] },
        { name: "Prototyping", items: [] },
      ])
    ).toEqual([
      { name: "Tools", items: ["Figma"] },
      { name: "Skills", items: ["Research", "Prototyping"] },
    ])
  })
})

describe("rewordedLines", () => {
  const parsed = (bullets: string[], summary = ""): ParsedCv => ({
    basics: { name: "Jane", headline: "", email: "", phone: "", location: "", links: [] },
    summary,
    experience: [{ company: "Acme Ltd", title: "Designer", location: "", start: "", end: "", current: false, bullets }],
    education: [],
    skills: [],
    certifications: [],
    projects: [],
    uncertain: [],
  })
  const file = "Jane Doe\nSummary\nDesigner with eight years of experience.\nExperience\n• Led the onboarding redesign\n  with engineering\n• Ran weekly research"

  it("accepts lines copied word for word, across line breaks, bullets and case", () => {
    expect(rewordedLines(file, parsed(["led the onboarding redesign with engineering", "Ran weekly research"], "Designer with eight years of experience."))).toEqual([])
  })

  it("lists bullets and summaries the parser reworded", () => {
    expect(rewordedLines(file, parsed(["Spearheaded the onboarding redesign"], "Seasoned designer."))).toEqual([
      "Summary: check it matches your file word for word",
      "Experience, Designer, Acme Ltd: a bullet may not match your file word for word",
    ])
  })
})
