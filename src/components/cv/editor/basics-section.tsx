"use client"

import { useRef, useState } from "react"
import { CircleAlert, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { TEMPLATES } from "@/lib/export/templates"
import { preparePhoto } from "@/lib/photo"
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

      <PhotoField />

      <div role="group" aria-labelledby="basics-links-label" className="flex flex-col gap-3 sm:col-span-2">
        <div className="flex flex-col gap-0.5">
          <p id="basics-links-label" className="text-small font-medium text-ink">
            Links
          </p>
          <p className="text-small text-ink-muted">
            Your CV shows each link&apos;s name, for example LinkedIn, and opens the address when clicked. Leave the name empty to show
            the address instead.
          </p>
        </div>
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

/** Optional photo for the Profile templates. It stays in this browser and is never sent to the AI. */
function PhotoField() {
  const { cv, update } = useEditor()
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const photo = cv.basics.photo
  const shown = TEMPLATES[cv.meta.templateId].photo
  const setPhoto = (value: string | undefined) => update((c) => ({ ...c, basics: { ...c.basics, photo: value } }))

  async function choose(file: File) {
    const result = await preparePhoto(file)
    if (input.current) input.current.value = ""
    if (!result.ok) return setError(result.message)
    setError(null)
    setPhoto(result.dataUrl)
    toast.success(photo ? "Photo replaced" : "Photo added")
  }

  return (
    <div role="group" aria-labelledby="basics-photo-label" className="flex flex-col gap-2 sm:col-span-2">
      <p id="basics-photo-label" className="text-small font-medium text-ink">
        Photo
      </p>
      <div className="flex items-center gap-3">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- a data URL made in this browser
          <img src={photo} alt="Your photo" className="size-14 shrink-0 rounded-control border border-line object-cover" />
        ) : (
          <div aria-hidden className="size-14 shrink-0 rounded-control border border-dashed border-line-strong bg-surface-sunken" />
        )}
        <div className="flex flex-wrap gap-2">
          <Button size="compact" onClick={() => input.current?.click()}>
            {photo ? "Replace photo" : "Add photo"}
          </Button>
          {photo && (
            <Button variant="ghost" size="compact" onClick={() => setPhoto(undefined)}>
              Remove photo
            </Button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-label="Photo, JPEG, PNG or WebP"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void choose(file)
          }}
        />
      </div>
      {error && (
        <p role="alert" className="flex items-start gap-1.5 text-small text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
      <p className="max-w-[70ch] text-small text-ink-muted">
        Optional. It appears only with the Profile templates and stays in this browser. Many employers in the UK, the US and
        Canada prefer CVs without a photo, and some applicant tracking systems skip images.
      </p>
      {photo && !shown && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-ink">
          <span>Your current template doesn&apos;t show the photo.</span>
          <Button
            variant="ghost"
            size="compact"
            onClick={() => {
              update((c) => ({ ...c, meta: { ...c.meta, templateId: "profile" } }))
              toast.success("Switched to the Profile template")
            }}
          >
            Use the Profile template
          </Button>
        </div>
      )}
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
