"use client"

import { useState } from "react"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useEditor } from "./context"

type Props = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  /** Path into cvIssues(); its message shows once the user has left the field. */
  issuePath?: string
  helper?: string
  multiline?: boolean
  type?: "text" | "email" | "tel" | "url"
  autoComplete?: string
  autoFocus?: boolean
  placeholder?: string
}

export function TextField({ id, label, value, onChange, issuePath, helper, multiline, autoFocus, ...inputProps }: Props) {
  const { issue } = useEditor()
  const [touched, setTouched] = useState(false)
  const error = touched && issuePath ? issue(issuePath) : undefined
  const common = {
    value,
    autoFocus,
    onBlur: () => setTouched(true),
  }
  return (
    <Field id={id} label={label} helper={helper} error={error}>
      {multiline ? (
        <Textarea {...common} onChange={(e) => onChange(e.target.value)} placeholder={inputProps.placeholder} />
      ) : (
        <Input {...common} {...inputProps} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  )
}
