import type { Metadata } from "next"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export const metadata: Metadata = { title: "Page not found" }

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[1200px] flex-col justify-center gap-4 px-4 sm:px-6 lg:px-8">
      <h1 className="text-page font-semibold text-ink">This page doesn&apos;t exist</h1>
      <p className="max-w-[60ch] text-body text-ink-muted">
        The link may be mistyped or out of date. Your CVs are still saved in this browser.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href="/cvs" className={buttonVariants({ variant: "primary" })}>
          Go to My CVs
        </Link>
        <Link href="/" className={buttonVariants({ variant: "ghost" })}>
          Go to the home page
        </Link>
      </div>
    </main>
  )
}
