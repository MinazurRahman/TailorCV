"use client"

import Link from "next/link"
import { useState } from "react"
import { CircleAlert, CircleCheck } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import type { Cv } from "@/lib/schema/cv"
import { cn } from "@/lib/utils"
import { useCvStore, useCvStoreHydrated } from "@/store/cvs"
import { BasicsSection, SummarySection } from "./basics-section"
import { EditorProvider } from "./context"
import {
  CertificationsSection,
  EducationSection,
  ExperienceSection,
  ProjectsSection,
  SkillsSection,
} from "./list-sections"

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

const sections = [
  { value: "basics", title: "Basic information", Body: BasicsSection },
  { value: "summary", title: "Summary", Body: SummarySection },
  { value: "experience", title: "Experience", Body: ExperienceSection, count: (cv: Cv) => count(cv.experience.length, "entry", "entries") },
  { value: "education", title: "Education", Body: EducationSection, count: (cv: Cv) => count(cv.education.length, "entry", "entries") },
  { value: "skills", title: "Skills", Body: SkillsSection, count: (cv: Cv) => count(cv.skills.length, "group", "groups") },
  { value: "certifications", title: "Certifications", Body: CertificationsSection, count: (cv: Cv) => count(cv.certifications.length, "entry", "entries") },
  { value: "projects", title: "Projects", Body: ProjectsSection, count: (cv: Cv) => count(cv.projects.length, "entry", "entries") },
]

export function CvWorkspace({ id }: { id: string }) {
  const hydrated = useCvStoreHydrated()
  const cv = useCvStore((s) => s.cvs[id])
  const [view, setView] = useState<"edit" | "preview">("edit")

  if (!hydrated) return <WorkspaceSkeleton />
  if (!cv)
    return (
      <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="pb-6 text-page font-semibold text-ink">CV not found</h1>
        <EmptyState action={<Link href="/cvs" className={buttonVariants()}>Go to My CVs</Link>}>
          This CV isn&apos;t stored in this browser. CVs stay on the device and browser where you created them.
        </EmptyState>
      </div>
    )

  return (
    <EditorProvider cv={cv}>
      <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col lg:h-dvh lg:min-h-0">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line bg-surface px-4 py-3 sm:px-6">
          <h1 className="min-w-0 truncate text-section font-semibold text-ink">{cv.meta.name}</h1>
          <SaveStatus />
          <div role="group" aria-label="View" className="flex w-full rounded-control border border-line-strong p-0.5 lg:hidden">
            {(["edit", "preview"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className="h-9 flex-1 rounded-[4px] text-body text-ink-muted aria-pressed:bg-ink aria-pressed:font-medium aria-pressed:text-surface pointer-coarse:h-10"
              >
                {v === "edit" ? "Edit" : "Preview"}
              </button>
            ))}
          </div>
        </div>
        <div className="grid flex-1 lg:min-h-0 lg:grid-cols-[45fr_55fr]">
          <section
            aria-label="Editor"
            className={cn("bg-surface lg:block lg:overflow-y-auto lg:border-r lg:border-line", view === "edit" ? "block" : "hidden")}
          >
            <Accordion multiple defaultValue={["basics"]} className="px-4 sm:px-6">
              {sections.map(({ value, title, Body, count }) => (
                <AccordionItem key={value} value={value}>
                  <AccordionTrigger>
                    {title}
                    {count && <span className="text-small font-normal text-ink-muted tabular-nums">{count(cv)}</span>}
                  </AccordionTrigger>
                  <AccordionContent>
                    <Body />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
          <section
            aria-label="Preview"
            className={cn("bg-canvas p-4 sm:p-8 lg:block lg:overflow-y-auto", view === "preview" ? "block" : "hidden")}
          >
            {/* Phase 3 renders the CV paper here. */}
            <div className="mx-auto flex aspect-[210/297] w-full max-w-[640px] items-center justify-center rounded-paper bg-paper p-8 shadow-paper">
              <p className="text-center text-small text-ink-muted">The preview of your CV appears here.</p>
            </div>
          </section>
        </div>
      </div>
    </EditorProvider>
  )
}

function SaveStatus() {
  const saveFailed = useCvStore((s) => s.saveFailed)
  return (
    <p role="status" className={cn("flex items-center gap-1.5 text-small", saveFailed ? "text-danger" : "text-ink-muted")}>
      {saveFailed ? (
        <>
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          Not saved. Your browser storage is full or blocked. Free up space or allow site data, then edit again.
        </>
      ) : (
        <>
          <CircleCheck aria-hidden className="size-4 shrink-0 text-success" />
          Saved in this browser
        </>
      )}
    </p>
  )
}

export function WorkspaceSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-6" aria-busy>
      <Skeleton className="h-7 w-64" />
      <div className="grid gap-6 lg:grid-cols-[45fr_55fr]">
        <div className="flex flex-col gap-3">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
        <Skeleton className="hidden aspect-[210/297] w-full max-w-[640px] lg:block" />
      </div>
    </div>
  )
}
