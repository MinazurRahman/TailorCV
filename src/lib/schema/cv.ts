import { z } from "zod"
import { jobAnalysisSchema } from "./job"

// CV data model. Strings may be empty so drafts can be saved at any time;
// cvIssues() reports what the user still needs to fix.

export const TEMPLATE_IDS = ["classic", "compact", "spacious", "profile", "profile-compact"] as const
export const PAPER_SIZES = ["a4", "letter"] as const
export type TemplateId = (typeof TEMPLATE_IDS)[number]
export type PaperSize = (typeof PAPER_SIZES)[number]

const id = z.string().min(1).max(64)
const text = (max: number) => z.string().max(max)

/** "" (not set), "YYYY", or "YYYY-MM". */
export const yearMonthSchema = z.string().regex(/^(\d{4}(-(0[1-9]|1[0-2]))?)?$/, "Use a year, or a month and year")

// Bullets carry ids so drag-and-drop and change tracking stay stable when they move.
export const lineItemSchema = z.strictObject({ id, text: text(1000) })

const dateRange = { start: yearMonthSchema, end: yearMonthSchema, current: z.boolean() }

export const linkSchema = z.strictObject({ id, label: text(60), url: text(300) })

/** A square JPEG made in the browser by `preparePhoto` (about 30 KB). Never sent to the AI. */
export const PHOTO_MAX_CHARS = 120_000
export const photoSchema = z
  .string()
  .max(PHOTO_MAX_CHARS)
  .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/, "The photo must be a JPEG image")

export const basicsSchema = z.strictObject({
  name: text(120),
  headline: text(160),
  email: text(200),
  phone: text(40),
  location: text(120),
  links: z.array(linkSchema).max(10),
  photo: photoSchema.optional(),
})

export const experienceSchema = z.strictObject({
  id,
  company: text(120),
  title: text(120),
  location: text(120),
  ...dateRange,
  bullets: z.array(lineItemSchema).max(30),
})

export const educationSchema = z.strictObject({
  id,
  institution: text(160),
  degree: text(120),
  field: text(120),
  ...dateRange,
  details: z.array(lineItemSchema).max(20),
})

export const skillGroupSchema = z.strictObject({ id, name: text(60), items: z.array(text(80)).max(60) })

export const certificationSchema = z.strictObject({ id, name: text(160), issuer: text(120), date: yearMonthSchema })

export const projectSchema = z.strictObject({
  id,
  name: text(120),
  description: text(600),
  bullets: z.array(lineItemSchema).max(20),
  /** The live project, for example a website or app store page. */
  link: text(300),
  /** The source code, for example on GitHub. Optional so older saved CVs stay valid. */
  repo: text(300).optional(),
})

/** Where an application stands, for the Applications board. */
export const APPLICATION_STATUSES = ["not_applied", "applied", "interview", "offer", "closed"] as const
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export const applicationSchema = z.strictObject({
  status: z.enum(APPLICATION_STATUSES),
  /** "" or "YYYY-MM-DD". */
  appliedOn: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  jobUrl: text(300),
  notes: text(2000),
})
export type Application = z.infer<typeof applicationSchema>
export const emptyApplication = (): Application => ({ status: "not_applied", appliedOn: "", jobUrl: "", notes: "" })

export const metaSchema = z.strictObject({
  id,
  name: text(120),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  templateId: z.enum(TEMPLATE_IDS),
  paperSize: z.enum(PAPER_SIZES),
  /** Set on CVs created from an uploaded file, until the person dismisses the review note. */
  imported: z.strictObject({ uncertain: z.array(text(200)).max(40) }).optional(),
  /** Set on CVs produced by the Tailor flow. Optional fields, so older saved CVs stay valid. */
  targetJob: z
    .strictObject({
      title: text(160),
      company: text(120).optional(),
      /** Keyword match score (0 to 100) against the job, after tailoring. */
      match: z.number().int().min(0).max(100).optional(),
      sourceCvId: id.optional(),
      /** The job as analysed when tailoring, so a cover letter can be written for it later. */
      analysis: jobAnalysisSchema.optional(),
    })
    .optional(),
  /** Set once the person tracks this tailored CV on the Applications board. */
  application: applicationSchema.optional(),
})

/** A cover letter written for this CV's job. The greeting, sign-off and contact details are added when it's shown. */
export const coverLetterSchema = z.strictObject({
  paragraphs: z.array(text(1500)).max(8),
  updatedAt: z.iso.datetime(),
})
export type CoverLetter = z.infer<typeof coverLetterSchema>

export const cvSchema = z.strictObject({
  meta: metaSchema,
  basics: basicsSchema,
  summary: text(2000),
  experience: z.array(experienceSchema).max(30),
  education: z.array(educationSchema).max(20),
  skills: z.array(skillGroupSchema).max(20),
  certifications: z.array(certificationSchema).max(30),
  projects: z.array(projectSchema).max(20),
  coverLetter: coverLetterSchema.optional(),
})

export type Cv = z.infer<typeof cvSchema>
export type LineItem = z.infer<typeof lineItemSchema>
export type Link = z.infer<typeof linkSchema>
export type Experience = z.infer<typeof experienceSchema>
export type Education = z.infer<typeof educationSchema>
export type SkillGroup = z.infer<typeof skillGroupSchema>
export type Certification = z.infer<typeof certificationSchema>
export type Project = z.infer<typeof projectSchema>

export const newId = () => crypto.randomUUID()

/** US Letter for the countries that use it, A4 everywhere else. */
export function defaultPaperSize(locale: string): PaperSize {
  return /-(US|CA|MX|PH|CL|CO|VE|GT|CR|PA|DO|PR|SV|NI)$/i.test(locale) ? "letter" : "a4"
}

export function emptyCv(name = "Untitled CV", now = new Date().toISOString(), paperSize: PaperSize = "a4"): Cv {
  return {
    meta: { id: newId(), name, createdAt: now, updatedAt: now, templateId: "classic", paperSize },
    basics: { name: "", headline: "", email: "", phone: "", location: "", links: [] },
    summary: "",
    experience: [],
    education: [],
    skills: [],
    certifications: [],
    projects: [],
  }
}

export const emptyExperience = (): Experience => ({
  id: newId(), company: "", title: "", location: "", start: "", end: "", current: false, bullets: [],
})
export const emptyEducation = (): Education => ({
  id: newId(), institution: "", degree: "", field: "", start: "", end: "", current: false, details: [],
})
export const emptyLineItem = (): LineItem => ({ id: newId(), text: "" })

/** Compares two non-empty dates. When either is year-only, only the years are compared. */
export function compareYearMonth(a: string, b: string) {
  if (a.length === 4 || b.length === 4) return Number(a.slice(0, 4)) - Number(b.slice(0, 4))
  return a < b ? -1 : a > b ? 1 : 0
}

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const

/** "2021-03" → "Mar 2021", "2021" → "2021", "" → "". */
export function formatYearMonth(value: string) {
  if (value.length !== 7) return value
  return `${MONTHS[Number(value.slice(5, 7)) - 1]} ${value.slice(0, 4)}`
}

/** One consistent format everywhere (design.md section 10): "Mar 2021 – Jun 2024", "Mar 2021 – Present". */
export function formatDateRange({ start, end, current }: { start: string; end: string; current: boolean }) {
  const to = current ? "Present" : formatYearMonth(end)
  return [formatYearMonth(start), to].filter(Boolean).join(" – ")
}

export type CvIssue = { path: string; message: string }

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const URLISH = /^(https?:\/\/)?[^\s.]+\.[^\s]{2,}$/

function dateRangeIssues(path: string, r: { start: string; end: string; current: boolean }): CvIssue[] {
  if (!r.start && (r.end || r.current)) return [{ path: `${path}.start`, message: "Add a start date." }]
  if (!r.start || r.current) return []
  if (!r.end) return [{ path: `${path}.end`, message: "Add an end date, or turn on Present." }]
  if (compareYearMonth(r.end, r.start) < 0)
    return [{ path: `${path}.end`, message: "The end date is before the start date. Choose a later end date." }]
  return []
}

/** Problems the user should fix. Paths use entry ids, not indexes, so they survive reordering. */
export function cvIssues(cv: Cv): CvIssue[] {
  const issues: CvIssue[] = []
  const { basics } = cv
  if (!basics.name.trim())
    issues.push({ path: "basics.name", message: "Add your full name. It appears at the top of your CV." })
  if (basics.email.trim() && !EMAIL.test(basics.email.trim()))
    issues.push({ path: "basics.email", message: "Enter an email address like name@example.com." })
  for (const link of basics.links)
    if (link.url.trim() && !URLISH.test(link.url.trim()))
      issues.push({ path: `basics.links.${link.id}.url`, message: "Enter a web address like linkedin.com/in/your-name." })
  for (const p of cv.projects)
    for (const [key, value] of [["link", p.link], ["repo", p.repo ?? ""]] as const)
      if (value.trim() && !URLISH.test(value.trim()))
        issues.push({ path: `projects.${p.id}.${key}`, message: "Enter a web address like github.com/your-name/project." })
  for (const e of cv.experience) issues.push(...dateRangeIssues(`experience.${e.id}`, e))
  for (const e of cv.education) issues.push(...dateRangeIssues(`education.${e.id}`, e))
  return issues
}
