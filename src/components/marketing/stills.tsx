import { CircleCheck, FileText, TriangleAlert } from "lucide-react"
import { cn } from "@/lib/utils"

// Stills of the real app for the landing page (design.md 7): built in HTML with the app's own tokens and
// copy, so they can't drift into promising something the product doesn't do. All are decorative for
// screen readers; the text next to each one says the same thing in words.

const panel = "rounded-panel border border-line bg-surface"

function Chip({ kind, children }: { kind: "matched" | "missing"; children: React.ReactNode }) {
  const Icon = kind === "matched" ? CircleCheck : TriangleAlert
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-tag px-2 text-tag font-medium",
        kind === "matched" ? "bg-success-soft text-success" : "bg-warning-soft text-warning"
      )}
    >
      <Icon className="size-3.5" />
      {children}
    </span>
  )
}

function Mark({ children }: { children: React.ReactNode }) {
  return <mark className="bg-mark text-paper-ink">{children}</mark>
}

function PaperHeading({ children }: { children: React.ReactNode }) {
  return <p className="mt-2.5 border-b border-paper-ink pb-px text-[12px] font-bold">{children}</p>
}

/** The hero: the job's requirements, the score, the paper with matches marked, and one change to decide on. */
export function WorkspaceIllustration() {
  return (
    <div aria-hidden className="grid gap-3 text-small sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col gap-3">
        <div className={cn(panel, "flex flex-col gap-2.5 p-3")}>
          <p className="font-medium text-ink">Senior product designer, Northwind</p>
          <div className="flex flex-col gap-1.5">
            <p className="text-ink-muted">Matched (3)</p>
            <div className="flex flex-wrap gap-1.5">
              <Chip kind="matched">Figma</Chip>
              <Chip kind="matched">User research</Chip>
              <Chip kind="matched">Prototyping</Chip>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <p className="text-ink-muted">Missing (1)</p>
            <div>
              <Chip kind="missing">Design systems</Chip>
            </div>
            <p className="text-ink-muted">Add these only if they are true for you.</p>
          </div>
        </div>
        <div className={cn(panel, "flex flex-col gap-2 p-3")}>
          <p className="font-medium text-ink">Match score</p>
          <div className="flex items-center gap-3">
            <p className="text-section font-semibold text-ink tabular-nums">
              <span className="text-ink-muted">54</span>
              <span className="px-1.5 text-ink-muted">→</span>78
            </p>
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-sunken">
              <div className="h-full w-[78%] rounded-full bg-ink" />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-paper bg-paper px-5 py-4 font-paper text-[11px] leading-[1.4] text-paper-ink shadow-paper sm:row-span-2">
        <p className="text-[15px] font-bold">Jane Doe</p>
        <p>Product designer</p>
        <p>jane@example.com | Leeds, UK</p>
        <PaperHeading>Summary</PaperHeading>
        <p className="mt-1">
          Product designer with eight years in B2B software, running <Mark>user research</Mark> and shipping onboarding work.
        </p>
        <PaperHeading>Experience</PaperHeading>
        <p className="mt-1 font-bold">Product designer, Acme Ltd</p>
        <p>Mar 2021 – Present | Leeds</p>
        <ul className="list-disc pl-4">
          <li>Redesigned onboarding with engineering, cutting first-week drop-off</li>
          <li>
            Ran weekly <Mark>user research</Mark> sessions with customers
          </li>
          <li>
            Built a <Mark>Figma</Mark> component library used by four teams
          </li>
        </ul>
        <p className="mt-1.5 font-bold">Junior designer, Brightside Studio</p>
        <p>Sep 2017 – Feb 2021 | Manchester</p>
        <ul className="list-disc pl-4">
          <li>
            Made clickable <Mark>prototypes</Mark> for client pitches
          </li>
          <li>Designed email and landing pages for retail clients</li>
        </ul>
        <PaperHeading>Education</PaperHeading>
        <p className="mt-1 font-bold">BA Graphic Design, University of Leeds</p>
        <p>2014 – 2017</p>
        <PaperHeading>Skills</PaperHeading>
        <p className="mt-1">
          Design: <Mark>Figma</Mark>, <Mark>Prototyping</Mark>, Sketch, Accessibility
        </p>
      </div>

      <ChangeStill className="sm:col-start-1" />
    </div>
  )
}

/** One suggested rewrite waiting for a decision, as the review screen shows it. */
export function ChangeStill({ className }: { className?: string }) {
  return (
    <div className={cn(panel, "flex flex-col gap-2 p-3 text-small", className)}>
      <p className="font-medium text-ink-muted">Experience › bullet 1</p>
      <div className="grid grid-cols-2 gap-2 text-ink">
        <div>
          <p className="text-tag text-ink-muted">Before</p>
          <p>
            <del className="rounded-[2px] bg-danger-soft decoration-danger">Worked on the</del> onboarding redesign{" "}
            <del className="rounded-[2px] bg-danger-soft decoration-danger">with engineering</del>
          </p>
        </div>
        <div>
          <p className="text-tag text-ink-muted">After</p>
          <p>
            <ins className="rounded-[2px] bg-success-soft underline decoration-success">Redesigned</ins> onboarding{" "}
            <ins className="rounded-[2px] bg-success-soft underline decoration-success">with engineering</ins>
          </p>
        </div>
      </div>
      <p className="text-ink-muted">Suggested rewrite. Check it matches your real experience.</p>
      <div className="flex gap-1">
        <span className="inline-flex h-7 items-center rounded-control border border-line-strong bg-surface px-2.5 font-medium text-ink">Accept change</span>
        <span className="inline-flex h-7 items-center px-2 text-ink">Edit</span>
        <span className="inline-flex h-7 items-center px-2 text-ink">Reject</span>
      </div>
    </div>
  )
}

/** Step 1: a file read in the browser. */
export function UploadStill() {
  return (
    <div aria-hidden className="flex h-full flex-col justify-center gap-3 rounded-panel border border-dashed border-line-strong bg-surface p-4 text-small">
      <div className="flex items-center gap-3 rounded-control border border-line bg-surface px-3 py-2">
        <FileText className="size-5 text-ink-muted" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-ink">jane-doe-cv.pdf</p>
          <p className="text-ink-muted">2 pages, read in this browser</p>
        </div>
        <CircleCheck className="size-4 text-success" />
      </div>
      <p className="text-ink-muted">Sorted into Experience, Education and Skills. Nothing is rewritten.</p>
    </div>
  )
}

/** Step 2: the job's skills checked against the CV. */
export function RequirementsStill() {
  return (
    <div aria-hidden className={cn(panel, "flex h-full flex-col gap-2 p-4 text-small")}>
      <p className="text-ink-muted">Required skills</p>
      <div className="flex flex-wrap gap-1.5">
        <Chip kind="matched">Figma</Chip>
        <Chip kind="matched">User research</Chip>
        <Chip kind="missing">Jira</Chip>
      </div>
      <label className="mt-1 flex items-center gap-2 text-ink">
        <span className="inline-block size-4 rounded-[4px] border border-line-strong bg-surface" />I have this: Jira
      </label>
    </div>
  )
}

/** Step 3: the downloads. */
export function DownloadStill() {
  return (
    <div aria-hidden className={cn(panel, "flex h-full flex-col justify-center gap-2 p-4 text-small")}>
      <p className="text-ink-muted">Main CV, tailored for Northwind</p>
      <div className="flex flex-wrap gap-1.5">
        {["Download DOCX", "PDF", "Plain text"].map((label, i) => (
          <span
            key={label}
            className={cn(
              "inline-flex h-8 items-center rounded-control border px-3 font-medium",
              i === 0 ? "border-ink bg-ink text-surface" : "border-line-strong bg-surface text-ink"
            )}
          >
            {label}
          </span>
        ))}
      </div>
      <p className="text-ink-muted">Your original CV is unchanged.</p>
    </div>
  )
}

/** Evidence for the truthfulness promise: a flagged change, worded as the review screen words it. */
export function FlaggedStill() {
  return (
    <div aria-hidden className="flex gap-2 rounded-control border border-warning/40 bg-warning-soft px-3 py-2.5 text-small text-ink">
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
      <div className="flex flex-col gap-0.5">
        <p className="font-medium">Flagged: check this before accepting</p>
        <p>Adds &ldquo;25%&rdquo;, which isn&apos;t in your CV.</p>
        <p>Add this only if it is true for you. Flagged changes are never included in Accept all.</p>
      </div>
    </div>
  )
}

/** Evidence for the ATS promise: the plain text a tracking system pulls out of the exported file. */
export function PlainTextStill() {
  return (
    <div aria-hidden className={cn(panel, "bg-surface-sunken px-4 py-3 font-paper text-[12px] leading-[1.5] whitespace-pre-line text-ink")}>
      {"Jane Doe\nProduct designer\njane@example.com | Leeds, UK\n\nExperience\nProduct designer, Acme Ltd\nMar 2021 – Present | Leeds\n- Ran weekly user research sessions with customers\n- Built a Figma component library used by four teams"}
    </div>
  )
}
