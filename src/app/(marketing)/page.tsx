import type { Metadata } from "next"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { WorkspaceIllustration } from "@/components/marketing/workspace-illustration"
import { FAQ } from "@/content/faq"

export const metadata: Metadata = {
  title: { absolute: "TailorCV: tailor your CV to each job" },
  description:
    "Paste a job description, review each suggested change to your CV, and download a DOCX, PDF or text file built to be readable by applicant tracking systems. Your CVs stay in your browser.",
}

const STEPS = [
  { title: "Add your CV", text: "Upload a PDF or DOCX, or fill in the sections yourself. Your CV stays in this browser." },
  {
    title: "Paste the job description",
    text: "TailorCV picks out the skills the job asks for and shows which ones your CV already covers.",
  },
  {
    title: "Review every change",
    text: "Accept, edit or reject each suggestion, then download your tailored CV. Your original stays as it was.",
  },
]

const container = "mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8"

export default function LandingPage() {
  return (
    <>
      <section className={`${container} grid items-center gap-10 py-12 lg:grid-cols-[1fr_1.15fr] lg:py-20`}>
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
            <Link href="#how-it-works" className="rounded-tag text-body font-medium text-primary underline-offset-4 hover:underline">
              See how it works
            </Link>
          </div>
        </div>
        <WorkspaceIllustration />
      </section>

      <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-4 border-t border-line bg-surface">
        <div className={`${container} py-12 lg:py-16`}>
          <h2 id="how-heading" className="text-section font-semibold text-ink">
            How it works
          </h2>
          <ol className="mt-6 grid gap-6 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-2">
                <span className="text-small font-medium text-ink-muted tabular-nums">Step {i + 1}</span>
                <h3 className="text-panel font-semibold text-ink">{step.title}</h3>
                <p className="max-w-[40ch] text-body text-ink-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="promise-heading" className="border-t border-line">
        <div className={`${container} grid gap-8 py-12 lg:grid-cols-2 lg:py-16`}>
          <h2 id="promise-heading" className="text-section font-semibold text-ink lg:col-span-2">
            Readable by applicant tracking systems, and true to you
          </h2>
          <div className="flex flex-col gap-2">
            <h3 className="text-panel font-semibold text-ink">Files that systems can read</h3>
            <p className="max-w-[60ch] text-body text-ink-muted">
              Every export uses one column, standard headings, real text and real bullet points in Arial. Built to be readable by
              applicant tracking systems. No tool can guarantee that a system or a recruiter will shortlist you.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="text-panel font-semibold text-ink">Only what you have done</h3>
            <p className="max-w-[60ch] text-body text-ink-muted">
              Suggestions may only reorder, rephrase and emphasise what is in your CV. A suggestion that adds a number, a name, a skill
              or a bigger role is flagged, and it is never applied unless you accept it.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="privacy-heading" className="border-t border-line bg-surface">
        <div className={`${container} flex flex-col gap-2 py-12 lg:py-16`}>
          <h2 id="privacy-heading" className="text-section font-semibold text-ink">
            Your CV stays with you
          </h2>
          <p className="max-w-[70ch] text-body text-ink-muted">
            Your CVs are stored in your browser, not on TailorCV&apos;s servers. There are no accounts and no tracking. Text goes to an
            AI service only when you ask for an AI action, and you can export or delete everything at any time.
          </p>
          <p>
            <Link href="/privacy" className="text-body font-medium text-primary underline-offset-4 hover:underline">
              Read the privacy page
            </Link>
          </p>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="border-t border-line">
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
    </>
  )
}
