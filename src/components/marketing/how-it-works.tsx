"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DownloadStill, RequirementsStill, UploadStill } from "./stills"

const STEPS = [
  { title: "Add your CV", text: "Upload a PDF or Word file, or start from a blank CV.", still: UploadStill },
  { title: "Paste the job description", text: "See which of the job's skills your CV already covers.", still: RequirementsStill },
  { title: "Review, then download", text: "Accept, edit or reject each change. Get DOCX, PDF or text.", still: DownloadStill },
]

/** The three real steps (numbering allowed, design.md 4). Choosing a step shows a still of that screen. */
export function HowItWorks() {
  return (
    <Tabs defaultValue={0} orientation="vertical" className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
      <TabsList className="flex-col items-stretch gap-2 border-b-0">
        {STEPS.map((step, i) => (
          <TabsTrigger
            key={step.title}
            value={i}
            className="group -mb-0 h-auto items-start gap-4 rounded-panel border border-transparent border-b p-4 text-left font-normal text-ink hover:bg-surface-sunken/60 data-active:border-line data-active:bg-surface data-active:font-normal pointer-coarse:h-auto"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line-strong text-small font-semibold tabular-nums group-data-active:border-ink group-data-active:bg-ink group-data-active:text-surface">
              {i + 1}
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="text-panel font-semibold">{step.title}</span>
              <span className="text-body text-ink-muted">{step.text}</span>
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
      {STEPS.map(({ title, still: Still }, i) => (
        <TabsContent key={title} value={i} className="grid min-h-72 place-items-center rounded-panel bg-canvas p-6 sm:p-10">
          <div className="w-full max-w-md">
            <Still />
          </div>
        </TabsContent>
      ))}
    </Tabs>
  )
}
