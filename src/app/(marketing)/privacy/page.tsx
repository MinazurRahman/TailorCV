import type { Metadata } from "next"
import Link from "next/link"
import { providerInfo } from "@/lib/ai/providers-info"

export const metadata: Metadata = {
  title: "Privacy",
  description: "What TailorCV stores, what it sends to an AI service and when, and how to delete your data.",
}

const container = "mx-auto w-full max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8"

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-section font-semibold text-ink">{title}</h2>
      <div className="flex max-w-[70ch] flex-col gap-2 text-body text-ink">{children}</div>
    </section>
  )
}

/** Plain-language privacy page (TASKS.md Phase 7, SECURITY.md 2). Sources: docs/privacy-notes.md. */
export default function PrivacyPage() {
  const provider = providerInfo(process.env.AI_PROVIDER)
  return (
    <div className={`${container} flex flex-col gap-10`}>
      <div className="flex flex-col gap-2">
        <h1 className="text-page font-semibold text-ink">Privacy</h1>
        <p className="max-w-[70ch] text-body text-ink-muted">
          The short version: your CVs live in your browser. Text goes to an AI service only when you ask for an AI action. There are no
          accounts and no tracking.
        </p>
      </div>

      <Section title="What stays in your browser">
        <p>
          Your CVs, your tailoring sessions and your settings are saved in this browser on this device. They are not sent to
          TailorCV&apos;s servers to be stored. They are not encrypted, so anyone who uses this browser profile can open them. On a shared
          or public computer, delete your data when you&apos;re finished.
        </p>
        <p>Files you upload are read in your browser. The file itself is never uploaded.</p>
      </Section>

      <Section title="What is sent, and when">
        <p>Text leaves your browser only when you ask for one of these AI actions:</p>
        <ul className="list-disc pl-5">
          <li>Analyze a job description: the job text you pasted.</li>
          <li>Suggest changes: your CV&apos;s content and the job&apos;s requirements. Your name, contact details, links and photo are left out.</li>
          <li>Import a CV: the text read from your file.</li>
          <li>Write a cover letter: your CV&apos;s content and the job&apos;s requirements. Your name, contact details, links and photo are left out.</li>
        </ul>
        <p>
          TailorCV&apos;s server passes this text to {provider.name} and returns the answer. It doesn&apos;t keep your CV or the text you
          send. To save repeat work, it remembers a job&apos;s analysis (the skills it found) for up to an hour, filed under a code that
          can&apos;t be turned back into the job text. Before your first AI action, TailorCV asks for your agreement.
        </p>
      </Section>

      <Section title={`What ${provider.name} does with it`}>
        <ul className="list-disc pl-5">
          {provider.terms.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {provider.policyUrl && (
          <p>
            {provider.name} has its own terms:{" "}
            <a href={provider.policyUrl} className="text-primary underline underline-offset-2" target="_blank" rel="noopener noreferrer">
              {provider.policyUrl.replace(/^https:\/\//, "")}
            </a>
            .
          </p>
        )}
      </Section>

      <Section title="Other services TailorCV uses">
        <ul className="list-disc pl-5">
          <li>
            Cloudflare Turnstile checks that you&apos;re a person before your first AI action. It reads technical details such as your IP
            address and browser type, only to detect and block bots.
          </li>
          <li>
            Upstash stores counters that limit how many AI requests can be made. They are filed under scrambled codes, not your IP address
            or any content.
          </li>
          <li>The site is hosted on Vercel, which keeps standard request logs. TailorCV&apos;s own logs never contain what you type.</li>
        </ul>
        <p>There are no analytics, advertising, chat widgets or tracking cookies. Fonts are served by TailorCV itself.</p>
      </Section>

      <Section title="Your choices">
        <ul className="list-disc pl-5">
          <li>Use TailorCV without AI: editing, the paper preview and exports all work without sending anything.</li>
          <li>
            Export or delete everything in{" "}
            <Link href="/settings" className="text-primary underline underline-offset-2">
              Settings
            </Link>
            . &quot;Delete all my data&quot; removes every CV and setting from this browser.
          </li>
          <li>Withdraw your agreement to AI use in Settings at any time.</li>
        </ul>
      </Section>
    </div>
  )
}
