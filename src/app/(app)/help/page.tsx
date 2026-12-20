import type { Metadata } from "next"
import Link from "next/link"
import { PageContainer, PageHeader } from "@/components/shell/page-header"
import { FAQ } from "@/content/faq"

export const metadata: Metadata = { title: "Help", description: "How tailoring works, what ATS-friendly means, and how to review suggested changes." }

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="flex scroll-mt-4 flex-col gap-2 border-t border-line pt-6">
      <h2 id={`${id}-heading`} className="text-section font-semibold text-ink">
        {title}
      </h2>
      <div className="flex max-w-[70ch] flex-col gap-2 text-body text-ink">{children}</div>
    </section>
  )
}

export default function HelpPage() {
  return (
    <PageContainer>
      <PageHeader title="Help" />
      <nav aria-label="On this page" className="pb-6">
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-body">
          {[
            ["#tailoring", "How tailoring works"],
            ["#ats", "What ATS-friendly means"],
            ["#review", "Reviewing changes"],
            ["#faq", "Questions"],
          ].map(([href, label]) => (
            <li key={href}>
              <a href={href} className="text-primary underline-offset-4 hover:underline">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col gap-8">
        <Section id="tailoring" title="How tailoring works">
          <ol className="flex list-decimal flex-col gap-1 pl-5">
            <li>
              Choose one of <Link href="/cvs" className="text-primary underline underline-offset-2">your CVs</Link> and paste the full job
              description in <Link href="/tailor" className="text-primary underline underline-offset-2">Tailor a CV</Link>.
            </li>
            <li>
              TailorCV lists the skills the job asks for and gives a keyword match score: the share of those skills that already appear in
              your CV, with required skills counting double. Remove anything it picked up by mistake.
            </li>
            <li>
              Under Missing keywords, tick only the skills you really have. Suggestions may use those, and nothing else that isn&apos;t
              in your CV.
            </li>
            <li>Choose Suggest changes, then review each one. Saving creates a new CV; your original is never changed.</li>
          </ol>
          <p className="text-ink-muted">
            The score measures wording only. It doesn&apos;t predict whether an applicant tracking system or a recruiter will shortlist you.
          </p>
        </Section>

        <Section id="ats" title="What ATS-friendly means">
          <p>
            Many employers use an applicant tracking system (ATS) to read CVs into a database. These systems struggle with tables,
            columns, text boxes, images and unusual headings. Every TailorCV export avoids them:
          </p>
          <ul className="list-disc pl-5">
            <li>One column, with standard headings: Summary, Experience, Education, Skills, Certifications, Projects.</li>
            <li>Real text and real bullet points in Arial, with contact details in the body of the page.</li>
            <li>One date format throughout, such as Mar 2021 – Jun 2024.</li>
          </ul>
          <p>The ATS check on the export page points out anything that commonly causes trouble, with what to change.</p>
        </Section>

        <Section id="review" title="Reviewing changes">
          <p>Each suggestion shows the text before and after. Removed words are struck through and added words are underlined.</p>
          <ul className="list-disc pl-5">
            <li>Accept change keeps the suggestion. Edit lets you rewrite it in your own words first. Reject leaves the original.</li>
            <li>Undo puts a change back to &quot;To review&quot;.</li>
            <li>
              A flagged change adds something TailorCV couldn&apos;t find in your CV, such as a number, a name, a skill or a bigger role. Accept
              it only if it is true for you. Accept all never includes flagged changes.
            </li>
            <li>The preview on the right shows your CV with only the changes you accepted.</li>
          </ul>
        </Section>

        <Section id="faq" title="Questions">
          <dl className="flex flex-col gap-4">
            {FAQ.map(({ q, a }) => (
              <div key={q} className="flex flex-col gap-1">
                <dt className="font-semibold">{q}</dt>
                <dd className="text-ink-muted">{a}</dd>
              </div>
            ))}
          </dl>
          <p>
            More about your data is on the <Link href="/privacy" className="text-primary underline underline-offset-2">privacy page</Link>.
          </p>
        </Section>
      </div>
    </PageContainer>
  )
}
