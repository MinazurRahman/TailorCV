import type { Metadata } from "next"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import {
  DownloadStill,
  FlaggedStill,
  PlainTextStill,
  RequirementsStill,
  UploadStill,
  WorkspaceIllustration,
} from "@/components/marketing/stills"
import { FAQ } from "@/content/faq"

export const metadata: Metadata = {
  title: { absolute: "TailorCV: tailor your CV to each job" },
  description:
    "Paste a job description, review each suggested change to your CV, and download a DOCX, PDF or text file built to be readable by applicant tracking systems. Your CVs stay in your browser.",
}

const STEPS = [
  {
    title: "Add your CV",
    text: "Upload a PDF or DOCX, or fill in the sections yourself. The file is read in this browser and your CV stays here.",
    still: UploadStill,
  },
  {
    title: "Paste the job description",
    text: "TailorCV picks out the skills the job asks for and shows which ones your CV already covers, and which it doesn't.",
    still: RequirementsStill,
  },
  {
    title: "Review every change, then download",
    text: "Accept, edit or reject each suggested rewrite. The tailored CV is saved as a new copy; your original stays as it was.",
    still: DownloadStill,
  },
]

const USES = [
  {
    title: "Applying to several jobs",
    text: "Keep one main CV and make a tailored copy for each application. Each copy is saved with the job's title and company, so you know what you sent where.",
  },
  {
    title: "Changing careers",
    text: "See which of the job's skills your experience already covers, and bring those to the top of your CV instead of burying them.",
  },
  {
    title: "Updating an old CV",
    text: "Upload the PDF or Word file you already have. TailorCV sorts it into sections you can edit, without rewriting anything.",
  },
  {
    title: "Applying through job portals",
    text: "Download a one-column DOCX with standard headings, built to be readable by applicant tracking systems, or copy the plain text into an application form.",
  },
]

const container = "mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8"
const textLink = "rounded-tag text-body font-medium text-primary underline-offset-4 hover:underline"

export default function LandingPage() {
  return (
    <>
      <section className={`${container} grid items-center gap-10 py-12 lg:grid-cols-[1fr_1.25fr] lg:py-20`}>
        <div className="flex flex-col gap-5">
          <h1 className="max-w-[18ch] text-page font-semibold text-ink sm:text-hero">Tailor your CV to each job without rewriting it by hand.</h1>
          <p className="max-w-[52ch] text-body text-ink-muted sm:text-panel">
            Paste a job description and TailorCV suggests changes that match it, using only what is already in your CV. You accept,
            edit or reject each one, then download a DOCX, PDF or text file.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/tailor" className={buttonVariants({ variant: "primary" })}>
              Tailor my CV
            </Link>
            <Link href="#how-it-works" className={textLink}>
              See how it works
            </Link>
          </div>
          <p className="text-small text-ink-muted">Free to use and no account needed. Start from a PDF, a Word file, or a blank CV.</p>
        </div>
        <WorkspaceIllustration />
      </section>

      <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-4 border-t border-line bg-surface">
        <div className={`${container} py-12 lg:py-16`}>
          <h2 id="how-heading" className="text-section font-semibold text-ink">
            How it works
          </h2>
          <p className="mt-2 max-w-[60ch] text-body text-ink-muted">Three steps, about five minutes for each job you apply to.</p>
          <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-6">
            {STEPS.map(({ title, text, still: Still }, i) => (
              <li key={title} className="flex flex-col gap-2">
                <div className="mb-2 h-40">
                  <Still />
                </div>
                <span className="text-small font-medium text-ink-muted tabular-nums">Step {i + 1}</span>
                <h3 className="text-panel font-semibold text-ink">{title}</h3>
                <p className="max-w-[40ch] text-body text-ink-muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="uses-heading" className="border-t border-line">
        <div className={`${container} grid gap-8 py-12 lg:grid-cols-[1fr_2fr] lg:py-16`}>
          <div className="flex flex-col gap-2">
            <h2 id="uses-heading" className="text-section font-semibold text-ink">
              When it helps
            </h2>
            <p className="max-w-[40ch] text-body text-ink-muted">TailorCV works with the CV you have. It doesn&apos;t write one for you.</p>
          </div>
          <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {USES.map((use) => (
              <li key={use.title} className="flex flex-col gap-1 border-l-2 border-line pl-4">
                <h3 className="text-panel font-semibold text-ink">{use.title}</h3>
                <p className="max-w-[48ch] text-body text-ink-muted">{use.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="promise-heading" className="border-t border-line bg-surface">
        <div className={`${container} grid gap-10 py-12 lg:grid-cols-2 lg:py-16`}>
          <h2 id="promise-heading" className="text-section font-semibold text-ink lg:col-span-2">
            Readable by applicant tracking systems, and true to you
          </h2>
          <div className="flex flex-col gap-2">
            <h3 className="text-panel font-semibold text-ink">Files that systems can read</h3>
            <p className="max-w-[60ch] text-body text-ink-muted">
              Every export uses one column, standard headings, real text and real bullet points in Arial. Built to be readable by
              applicant tracking systems. No tool can guarantee that a system or a recruiter will shortlist you.
            </p>
            <div className="mt-3">
              <PlainTextStill />
            </div>
            <p className="text-small text-ink-muted">What a tracking system reads from the file: plain text, in order.</p>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="text-panel font-semibold text-ink">Only what you have done</h3>
            <p className="max-w-[60ch] text-body text-ink-muted">
              Suggestions may only reorder, rephrase and emphasise what is in your CV. A suggestion that adds a number, a name, a skill
              or a bigger role is flagged, and it is never applied unless you accept it.
            </p>
            <div className="mt-3">
              <FlaggedStill />
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="privacy-heading" className="border-t border-line">
        <div className={`${container} flex flex-col gap-2 py-12 lg:py-16`}>
          <h2 id="privacy-heading" className="text-section font-semibold text-ink">
            Your CV stays with you
          </h2>
          <p className="max-w-[70ch] text-body text-ink-muted">
            Your CVs are stored in your browser, not on TailorCV&apos;s servers. There are no accounts and no tracking. Text goes to an
            AI service only when you ask for an AI action, and you can export or delete everything at any time.
          </p>
          <p>
            <Link href="/privacy" className={textLink}>
              Read the privacy page
            </Link>
          </p>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="border-t border-line bg-surface">
        <div className={`${container} py-12 lg:py-16`}>
          <h2 id="faq-heading" className="text-section font-semibold text-ink">
            Questions
          </h2>
          <dl className="mt-6 grid max-w-[80ch] gap-6">
            {FAQ.map(({ q, a }) => (
              <div key={q} className="flex flex-col gap-1">
                <dt className="text-panel font-semibold text-ink">{q}</dt>
                <dd className="text-body text-ink-muted">{a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="start-heading" className="border-t border-line">
        <div className={`${container} flex flex-col gap-4 py-12 lg:py-16`}>
          <h2 id="start-heading" className="text-section font-semibold text-ink">
            Start with the CV you already have
          </h2>
          <p className="max-w-[60ch] text-body text-ink-muted">
            Upload it and tailor it to the next job you apply for. Nothing changes until you accept it.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/cvs/import" className={buttonVariants({ variant: "secondary" })}>
              Upload my CV
            </Link>
            <Link href="/cvs" className={textLink}>
              Start from scratch
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
