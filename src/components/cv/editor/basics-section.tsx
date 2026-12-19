"use client"

import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { newId, type Cv } from "@/lib/schema/cv"
import { useEditor } from "./context"
import { TextField } from "./text-field"

export function BasicsSection() {
  const { cv, update } = useEditor()
  const { basics } = cv
  const set = (patch: Partial<Cv["basics"]>) => update((c) => ({ ...c, basics: { ...c.basics, ...patch } }))
  const setLinks = (change: (links: Cv["basics"]["links"]) => Cv["basics"]["links"]) =>
    update((c) => ({ ...c, basics: { ...c.basics, links: change(c.basics.links) } }))

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField id="basics-name" label="Full name" value={basics.name} onChange={(name) => set({ name })} issuePath="basics.name" autoComplete="name" />
      <TextField
        id="basics-headline"
        label="Headline"
        helper="One line under your name, for example Senior product designer."
        value={basics.headline}
        onChange={(headline) => set({ headline })}
      />
      <TextField id="basics-email" label="Email" type="email" autoComplete="email" value={basics.email} onChange={(email) => set({ email })} issuePath="basics.email" />
      <TextField id="basics-phone" label="Phone" type="tel" autoComplete="tel" value={basics.phone} onChange={(phone) => set({ phone })} />
      <TextField
        id="basics-location"
        label="Location"
        helper="City and country is enough."
        value={basics.location}
        onChange={(location) => set({ location })}
      />

      <div role="group" aria-labelledby="basics-links-label" className="flex flex-col gap-3 sm:col-span-2">
        <p id="basics-links-label" className="text-small font-medium text-ink">
          Links
        </p>
        {basics.links.map((link, index) => (
          <div key={link.id} className="grid grid-cols-[1fr_auto] items-end gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]">
            <div className="col-span-2 sm:col-span-1">
              <TextField
                id={`link-${link.id}-label`}
                label={`Link ${index + 1} name`}
                placeholder="LinkedIn"
                value={link.label}
                onChange={(label) => setLinks((l) => l.map((x) => (x.id === link.id ? { ...x, label } : x)))}
              />
            </div>
            <TextField
              id={`link-${link.id}-url`}
              label={`Link ${index + 1} address`}
              type="url"
              placeholder="linkedin.com/in/your-name"
              value={link.url}
              onChange={(url) => setLinks((l) => l.map((x) => (x.id === link.id ? { ...x, url } : x)))}
              issuePath={`basics.links.${link.id}.url`}
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove link ${index + 1}`}
              className="self-start sm:mt-6.5"
              onClick={() => setLinks((l) => l.filter((x) => x.id !== link.id))}
            >
              <X aria-hidden />
            </Button>
          </div>
        ))}
        {basics.links.length < 10 && (
          <div>
            <Button variant="ghost" size="compact" onClick={() => setLinks((l) => [...l, { id: newId(), label: "", url: "" }])}>
              Add link
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export function SummarySection() {
  const { cv, update } = useEditor()
  return (
    <TextField
      id="summary"
      label="Summary"
      helper="Three or four sentences about your experience and what you are best at."
      multiline
      value={cv.summary}
      onChange={(summary) => update((c) => ({ ...c, summary }))}
    />
  )
}
