"use client"

import { useState } from "react"
import { CircleAlert } from "lucide-react"
import { fieldClasses } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { MONTHS } from "@/lib/schema/cv"
import { cn } from "@/lib/utils"

const thisYear = new Date().getFullYear()
const YEARS = Array.from({ length: 67 }, (_, i) => String(thisYear + 6 - i))
const selectClasses = cn(fieldClasses, "h-9 pointer-coarse:h-11")

/** Month is optional so year-only dates ("2015") stay possible. Value is "", "YYYY" or "YYYY-MM". */
export function MonthYearField({
  id,
  label,
  value,
  onChange,
  disabled,
  error,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  error?: string
}) {
  // A month picked before a year is held here until a year makes it a valid date.
  const [pendingMonth, setPendingMonth] = useState("")
  const year = value.slice(0, 4)
  const month = year ? value.slice(5, 7) : pendingMonth
  const errorId = `${id}-error`

  const setMonth = (m: string) => (year ? onChange(m ? `${year}-${m}` : year) : setPendingMonth(m))
  const setYear = (y: string) => {
    onChange(y ? (month ? `${y}-${month}` : y) : "")
    setPendingMonth(y ? "" : month)
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5" disabled={disabled}>
      <legend className="pb-1.5 text-small font-medium text-ink">{label}</legend>
      <div className="grid grid-cols-[1fr_1fr] gap-2">
        <select
          id={`${id}-month`}
          aria-label={`${label}, month`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={selectClasses}
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        >
          <option value="">Month</option>
          {MONTHS.map((m, i) => (
            <option key={m} value={String(i + 1).padStart(2, "0")}>
              {m}
            </option>
          ))}
        </select>
        <select
          id={`${id}-year`}
          aria-label={`${label}, year`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={selectClasses}
          value={year}
          onChange={(e) => setYear(e.target.value)}
        >
          <option value="">Year</option>
          {YEARS.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </div>
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-small text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </p>
      )}
    </fieldset>
  )
}

type Range = { start: string; end: string; current: boolean }

export function DateRangeFields({
  id,
  value,
  onChange,
  currentLabel,
  issue,
}: {
  id: string
  value: Range
  onChange: (patch: Partial<Range>) => void
  currentLabel: string
  issue: (field: "start" | "end") => string | undefined
}) {
  return (
    <div className="flex flex-col gap-3 sm:col-span-2">
      <div className="grid gap-4 sm:grid-cols-2">
        <MonthYearField
          id={`${id}-start`}
          label="Start date"
          value={value.start}
          onChange={(start) => onChange({ start })}
          error={issue("start")}
        />
        <MonthYearField
          id={`${id}-end`}
          label="End date"
          value={value.current ? "" : value.end}
          onChange={(end) => onChange({ end })}
          disabled={value.current}
          error={issue("end")}
        />
      </div>
      <Label className="flex w-fit items-center gap-2 font-normal">
        <Switch checked={value.current} onCheckedChange={(current) => onChange({ current, end: "" })} />
        {currentLabel}
      </Label>
    </div>
  )
}
