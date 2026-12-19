import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

// Phase 7 builds the full landing page from design.md section 7.
export default function LandingPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[1200px] flex-col justify-center gap-6 px-4 sm:px-6 lg:px-8">
      <h1 className="max-w-[20ch] text-page font-semibold text-ink sm:text-hero">
        Tailor your CV to each job without rewriting it by hand.
      </h1>
      <p className="max-w-[60ch] text-body text-ink-muted">
        Paste a job description, review each suggested change, and export a file built to be readable by
        applicant tracking systems.
      </p>
      <div>
        <Link href="/cvs" className={buttonVariants({ variant: "primary" })}>
          Tailor my CV
        </Link>
      </div>
    </main>
  )
}
