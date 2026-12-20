import type { Metadata } from "next"
import Link from "next/link"
import { Building2, Check, Compass, FileUp, Layers, Lock, Trash2, UserX } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { HowItWorks } from "@/components/marketing/how-it-works"
import { FlaggedStill, PlainTextStill, WorkspaceIllustration } from "@/components/marketing/stills"
import { FAQ } from "@/content/faq"

export const metadata: Metadata = {
  title: { absolute: "TailorCV: tailor your CV to each job" },
  description:
    "Paste a job description, review each suggested change to your CV, and download a DOCX, PDF or text file built to be readable by applicant tracking systems. Your CVs stay in your browser.",
}

const FACTS = ["Free", "No account", "PDF or Word in, DOCX, PDF or text out"]

const USES = [
  { icon: Layers, title: "Several applications", text: "A tailored copy for each job, saved next to your main CV." },
  { icon: Compass, title: "Changing careers", text: "Bring the experience the new field values to the top." },
  { icon: FileUp, title: "An old CV file", text: "Upload it and edit it in sections. Nothing is rewritten." },
  { icon: Building2, title: "Job portals", text: "A one-column DOCX that tracking systems can read." },
]

const PRIVACY = [
  { icon: Lock, title: "Stored in your browser", text: "Not on TailorCV's servers." },
  { icon: UserX, title: "No account, no tracking", text: "Nothing to sign up for." },
  { icon: Trash2, title: "Yours to delete", text: "Export or delete everything in Settings." },
]

const container = "mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8"
const textLink = "rounded-tag text-body font-medium text-primary underline-offset-4 hover:underline"
const sectionTitle = "text-page font-semibold text-ink"

export default function LandingPage() {
  return (
    <>
      <section className={`${container} grid items-center gap-12 py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-20`}>
        <div className="flex flex-col gap-6">
          <h1 className="text-page font-semibold text-ink sm:text-hero lg:text-display">Tailor your CV to each job without rewriting it by hand.</h1>
          <p className="max-w-[46ch] text-panel text-ink-muted">
            Paste a job post. TailorCV suggests changes using only what&apos;s already in your CV, and you decide on each one.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/tailor" className={buttonVariants({ variant: "primary", size: "lg" })}>
              Tailor my CV
            </Link>
            <Link href="#how-it-works" className={textLink}>
              See how it works
            </Link>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-small text-ink-muted">
            {FACTS.map((fact) => (
              <li key={fact} className="flex items-center gap-1.5">
                <Check aria-hidden className="size-4 text-success" />
                {fact}
              </li>
            ))}
          </ul>
        </div>
        <WorkspaceIllustration />
      </section>

      <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-4 border-t border-line bg-surface">
        <div className={`${container} flex flex-col gap-8 py-16 lg:py-20`}>
          <h2 id="how-heading" className={sectionTitle}>
            How it works
          </h2>
          <HowItWorks />
        </div>
      </section>

      <section aria-labelledby="uses-heading">
        <div className={`${container} flex flex-col gap-8 py-16 lg:py-20`}>
          <h2 id="uses-heading" className={sectionTitle}>
            When it helps
          </h2>
          <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {USES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex flex-col gap-3">
                <span className="grid size-11 place-items-center rounded-panel bg-primary-soft text-primary">
                  <Icon aria-hidden className="size-5" strokeWidth={1.75} />
                </span>
                <h3 className="text-panel font-semibold text-ink">{title}</h3>
                <p className="text-body text-ink-muted">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="promise-heading" className="bg-ink text-canvas dark:border-y dark:border-line dark:bg-surface dark:text-ink">
        <div className={`${container} grid gap-12 py-16 lg:grid-cols-2 lg:py-20`}>
          <h2 id="promise-heading" className="text-page font-semibold lg:col-span-2">
            Readable by tracking systems, and true to you
          </h2>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h3 className="text-panel font-semibold">Files systems can read</h3>
              <p className="max-w-[52ch] text-body opacity-80">One column, standard headings, real text. This is what a system reads:</p>
            </div>
            <PlainTextStill />
          </div>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h3 className="text-panel font-semibold">Only what you&apos;ve done</h3>
              <p className="max-w-[52ch] text-body opacity-80">
                A suggestion that adds a number, a name, a skill or a bigger role is flagged, and never applied without you.
              </p>
            </div>
            <FlaggedStill />
          </div>
        </div>
      </section>

      <section aria-labelledby="privacy-heading">
        <div className={`${container} flex flex-col gap-8 py-16 lg:py-20`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 id="privacy-heading" className={sectionTitle}>
              Your CV stays with you
            </h2>
            <Link href="/privacy" className={textLink}>
              Read the privacy page
            </Link>
          </div>
          <ul className="grid gap-6 sm:grid-cols-3">
            {PRIVACY.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-panel bg-primary-soft text-primary">
                  <Icon aria-hidden className="size-5" strokeWidth={1.75} />
                </span>
                <div className="flex flex-col">
                  <h3 className="text-panel font-semibold text-ink">{title}</h3>
                  <p className="text-body text-ink-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="border-t border-line bg-surface">
        <div className={`${container} grid gap-8 py-16 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:py-20`}>
          <h2 id="faq-heading" className={sectionTitle}>
            Questions
          </h2>
          <Accordion>
            {FAQ.map(({ q, a }) => (
              <AccordionItem key={q} value={q}>
                <AccordionTrigger>{q}</AccordionTrigger>
                <AccordionContent>
                  <p className="max-w-[65ch] text-body text-ink-muted">{a}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section aria-labelledby="start-heading" className={`${container} py-16 lg:py-20`}>
        <div className="flex flex-col items-start gap-6 rounded-panel bg-primary-soft px-6 py-10 sm:px-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2">
            <h2 id="start-heading" className={sectionTitle}>
              Start with the CV you already have
            </h2>
            <p className="text-body text-ink-muted">Nothing changes until you accept it.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/cvs/import" className={buttonVariants({ variant: "primary", size: "lg" })}>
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
