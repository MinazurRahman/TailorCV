"use client"

import { useState } from "react"
import { CircleCheck, TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { atsCheck } from "@/lib/export/atsCheck"
import { createExportFile, FORMATS, saveBlob, type ExportFormat } from "@/lib/export/export-file"
import { PAPER, TEMPLATES } from "@/lib/export/templates"
import { PAPER_SIZES, TEMPLATE_IDS, type Cv } from "@/lib/schema/cv"
import { cn } from "@/lib/utils"
import { useCvStore } from "@/store/cvs"

/** Template, paper and file type choices, ATS checks, and the download. Reused by the tailoring Export step. */
export function ExportPanel({ cv, pageCount }: { cv: Cv; pageCount?: number }) {
  const [format, setFormat] = useState<ExportFormat>("docx")
  const [busy, setBusy] = useState(false)
  const checks = atsCheck(cv, pageCount)
  const passed = checks.filter((c) => c.status === "pass").length
  const setMeta = (meta: Partial<Cv["meta"]>) => useCvStore.getState().updateCv(cv.meta.id, (c) => ({ ...c, meta: { ...c.meta, ...meta } }))

  async function download() {
    setBusy(true)
    try {
      const { blob, filename } = await createExportFile(cv, format, `${window.location.origin}/fonts`)
      saveBlob(blob, filename)
      toast.success(`${FORMATS[format].label} downloaded`)
    } catch {
      toast.error("The file couldn't be created. Try again, or choose a different file type.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-8 p-4 sm:p-6">
      <RadioGroup
        legend="Template"
        name="template"
        value={cv.meta.templateId}
        onChange={(templateId) => setMeta({ templateId })}
        options={TEMPLATE_IDS.map((id) => ({ value: id, label: TEMPLATES[id].name, description: TEMPLATES[id].description }))}
      />
      <RadioGroup
        legend="Paper size"
        name="paper"
        inline
        value={cv.meta.paperSize}
        onChange={(paperSize) => setMeta({ paperSize })}
        options={PAPER_SIZES.map((id) => ({ value: id, label: PAPER[id].label }))}
      />
      <RadioGroup
        legend="File type"
        name="format"
        value={format}
        onChange={setFormat}
        options={(Object.keys(FORMATS) as ExportFormat[]).map((id) => ({ value: id, ...FORMATS[id] }))}
      />

      <section aria-labelledby="ats-heading" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="ats-heading" className="text-panel font-semibold text-ink">
            ATS check
          </h2>
          <p className="text-small text-ink-muted tabular-nums">
            {passed} of {checks.length} passed
          </p>
        </div>
        <p className="text-small text-ink-muted">
          Built to be readable by applicant tracking systems. These checks catch the most common problems.
        </p>
        <ul className="flex flex-col divide-y divide-line rounded-panel border border-line bg-surface">
          {checks.map((check) => (
            <li key={check.id} className="flex gap-3 px-4 py-3">
              {check.status === "pass" ? (
                <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
              ) : (
                <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
              )}
              <div className="flex flex-col">
                <span className="font-medium text-ink">
                  <span className="sr-only">{check.status === "pass" ? "Passed: " : "Needs attention: "}</span>
                  {check.title}
                </span>
                <span className="text-small text-ink-muted">{check.detail}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div>
        <Button variant="primary" onClick={download} disabled={busy}>
          {busy ? `Preparing ${FORMATS[format].label}` : `Download ${FORMATS[format].label}`}
        </Button>
      </div>
    </div>
  )
}

function RadioGroup<T extends string>({
  legend,
  name,
  value,
  onChange,
  options,
  inline,
}: {
  legend: string
  name: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string; description?: string }[]
  inline?: boolean
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="pb-2 text-panel font-semibold text-ink">{legend}</legend>
      <div className={cn("flex gap-2", inline ? "flex-row flex-wrap" : "flex-col")}>
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex cursor-pointer gap-3 rounded-control border px-3 py-2.5 transition-colors duration-120 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary has-focus-visible:outline-solid",
              value === option.value ? "border-primary bg-primary-soft" : "border-line bg-surface"
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="mt-1 size-4 shrink-0 accent-primary focus-visible:outline-none"
            />
            <span className="flex flex-col">
              <span className="font-medium text-ink">{option.label}</span>
              {option.description && <span className="text-small text-ink-muted">{option.description}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
