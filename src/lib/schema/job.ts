import { z } from "zod"

// What the AI found in a job description, after the person's edits. Kept here so a tailored CV can
// store the job it was tailored for (for its cover letter) without the CV schema importing the AI layer.

const term = z.string().trim().min(1).max(80)
const terms = (max: number) => z.array(term).max(max)

export const SENIORITY = ["entry", "mid", "senior", "lead", "executive", "unspecified"] as const

export const jobAnalysisSchema = z.strictObject({
  title: z.string().max(160),
  company: z.string().max(120).optional(),
  seniority: z.enum(SENIORITY),
  requiredSkills: terms(40),
  preferredSkills: terms(40),
  responsibilities: z.array(z.string().trim().min(1).max(300)).max(30),
  keywords: terms(60),
  tools: terms(40),
  softSkills: terms(30),
})
export type JobAnalysis = z.infer<typeof jobAnalysisSchema>
