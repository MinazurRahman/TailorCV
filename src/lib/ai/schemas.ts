import { z } from "zod"
import { cvSchema, yearMonthSchema, type Cv } from "@/lib/schema/cv"
import { jobAnalysisSchema, SENIORITY, type JobAnalysis } from "@/lib/schema/job"
import { TEXT_LIMITS } from "@/lib/security/limits"

// API boundary schemas. Inputs are strict (unknown keys rejected, SECURITY.md 3E).
// Model outputs strip unknown keys and are validated before anything is used (SECURITY.md 5.2).

const term = z.string().trim().min(1).max(80)
const terms = (max: number) => z.array(term).max(max)

export { SENIORITY, jobAnalysisSchema, type JobAnalysis }

/** "Product designer at Northwind", without repeating a company the title already names. */
export function roleLabel(title: string, company?: string) {
  const t = title.trim()
  const c = company?.trim()
  return c && !t.toLowerCase().includes(c.toLowerCase()) ? `${t} at ${c}` : t
}

// ---- Inputs ----

export const sessionInputSchema = z.strictObject({ token: z.string().min(1).max(2048) })

export const analyzeJobInputSchema = z.strictObject({
  jobText: z.string().min(1).max(TEXT_LIMITS.jobChars),
  title: z.string().max(160).optional(),
  company: z.string().max(120).optional(),
})

export const tailorInputSchema = z.strictObject({
  cv: cvSchema,
  job: jobAnalysisSchema,
  /** Missing keywords the user ticked as true for them; the only new skills the model may add. */
  confirmedExtraSkills: terms(30).default([]),
})

export const parseCvInputSchema = z.strictObject({ text: z.string().min(1).max(TEXT_LIMITS.cvChars) })

export const coverLetterInputSchema = z.strictObject({ cv: cvSchema, job: jobAnalysisSchema })

// ---- Model outputs ----

const nullable = <T extends z.ZodType>(s: T) => s.nullish().transform((v) => v ?? undefined)

export const jobAnalysisOutputSchema = z.union([
  z.object({ error: z.literal("not_a_job") }),
  z.object({
    title: z.string().max(160).catch(""),
    company: nullable(z.string().max(120)),
    seniority: z.enum(SENIORITY).catch("unspecified"),
    requiredSkills: terms(40),
    preferredSkills: terms(40),
    // Over-long items are shortened rather than failing the whole answer.
    responsibilities: z.array(z.string().trim().min(1).transform((r) => r.slice(0, 300))).max(30),
    keywords: terms(60),
    tools: terms(40),
    softSkills: terms(30),
  }),
])

/** A proposed edit. `path` uses entry ids, e.g. "experience.<id>.bullets.<bulletId>". */
export const proposedChangeSchema = z.object({
  path: z.string().max(200),
  after: z.union([z.string().max(1000), z.array(z.string().max(80)).max(60)]),
  reason: z.string().max(300).catch(""),
  keywordsUsed: terms(10).catch([]),
})
export type ProposedChange = z.infer<typeof proposedChangeSchema>

export const tailorOutputSchema = z.union([
  z.object({ error: z.literal("not_a_cv") }),
  z.object({ changes: z.array(proposedChangeSchema).max(60) }),
])

const looseDate = z.string().max(20).catch("").transform((v) => (yearMonthSchema.safeParse(v).success ? v : ""))
const text = (max: number) => z.string().max(max).catch("")
const lines = z.array(z.string().max(1000)).max(30).catch([])

export const parsedCvOutputSchema = z.union([
  z.object({ error: z.literal("not_a_cv") }),
  z.object({
    basics: z.object({
      name: text(120),
      headline: text(160),
      email: text(200),
      phone: text(40),
      location: text(120),
      links: z.array(z.object({ label: text(60), url: text(300) })).max(10).catch([]),
    }),
    summary: text(2000),
    experience: z
      .array(z.object({ company: text(120), title: text(120), location: text(120), start: looseDate, end: looseDate, current: z.boolean().catch(false), bullets: lines }))
      .max(30)
      .catch([]),
    education: z
      .array(z.object({ institution: text(160), degree: text(120), field: text(120), start: looseDate, end: looseDate, current: z.boolean().catch(false), details: lines }))
      .max(20)
      .catch([]),
    skills: z.array(z.object({ name: text(60), items: z.array(z.string().max(80)).max(60).catch([]) })).max(20).catch([]),
    certifications: z.array(z.object({ name: text(160), issuer: text(120), date: looseDate })).max(30).catch([]),
    projects: z.array(z.object({ name: text(120), description: text(600), bullets: lines, link: text(300) })).max(20).catch([]),
    /** Plain-language names of fields the model was unsure about, e.g. "Experience 2 dates". */
    uncertain: z.array(z.string().max(120)).max(30).catch([]),
  }),
])

// ---- Route responses ----

export type ReviewedChange = {
  id: string
  path: string
  kind: "text" | "order" | "skills"
  /** Where the change is, in words: "Experience › Product designer, Acme Ltd › bullet 2". */
  label: string
  before: string | string[]
  after: string | string[]
  reason: string
  keywordsUsed: string[]
  /** True when the change adds something not found in the CV or the confirmed skills. Never auto-accepted. */
  suspicious: boolean
  /** Why it was flagged, in plain language. */
  flags: string[]
}

export type TailorResponse = { changes: ReviewedChange[]; tailoredCv: Cv; droppedChanges: number }
export type ParseCvResponse = { cv: Cv; uncertain: string[] }

/** Body paragraphs only: the greeting, sign-off and the person's name are added in the browser. */
export const coverLetterOutputSchema = z.union([
  z.object({ error: z.literal("not_a_cv") }),
  z.object({ paragraphs: z.array(z.string().trim().min(1).max(1500)).min(2).max(6) }),
])
export type CoverLetterResponse = { paragraphs: { text: string; flags: string[] }[] }
