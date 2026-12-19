"use client"

import Link from "next/link"
import { CircleAlert, CircleCheck } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { buttonVariants } from "@/components/ui/button"
import { PreviewPane } from "@/components/cv/paper/preview-pane"
import { CvGate, WorkspaceFrame } from "@/components/cv/workspace-frame"
import type { Cv } from "@/lib/schema/cv"
import { cn } from "@/lib/utils"
import { useCvStore } from "@/store/cvs"
import { BasicsSection, SummarySection } from "./basics-section"
import { EditorProvider } from "./context"
import { ImportNotice } from "./import-notice"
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
  return (
    <CvGate id={id}>
      {(cv) => (
        <EditorProvider cv={cv}>
          <WorkspaceFrame
            title={cv.meta.name}
            status={<SaveStatus />}
            action={
              <Link href={`/cvs/${id}/export`} className={buttonVariants({ variant: "primary", size: "compact" })}>
                Export
              </Link>
            }
            leftName="Edit"
            left={
              <>
                <ImportNotice />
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
              </>
            }
            right={<PreviewPane cv={cv} controls />}
          />
        </EditorProvider>
      )}
    </CvGate>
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
