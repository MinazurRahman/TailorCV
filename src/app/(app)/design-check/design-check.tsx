"use client"

import { useState } from "react"
import { toast } from "sonner"
import { CircleCheck, TriangleAlert } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { PageContainer, PageHeader } from "@/components/shell/page-header"
import { TurnstileCheck } from "@/components/security/turnstile-check"

// Static stand-ins for pointer and keyboard states so every state is visible at once.
const FOCUS = "outline-2 outline-offset-2 outline-primary outline-solid"
const HOVER = { primary: "bg-primary-hover", secondary: "bg-surface-sunken", ghost: "bg-surface-sunken" } as const

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line py-8">
      <h2 className="pb-4 text-section font-semibold text-ink">{title}</h2>
      {children}
    </section>
  )
}

function StateRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid items-center gap-3 py-2 sm:grid-cols-[120px_1fr]">
      <span className="text-small text-ink-muted">{label}</span>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  )
}

const swatches = [
  "canvas", "surface", "surface-sunken", "ink", "ink-muted", "ink-faint", "line", "line-strong",
  "primary", "primary-soft", "success", "success-soft", "warning", "warning-soft", "danger", "danger-soft", "mark",
] as const

function BotCheckDemo() {
  const [state, setState] = useState<"idle" | "checking" | "verified" | string>("idle")
  if (state === "idle") return <Button onClick={() => setState("checking")}>Start the bot check</Button>
  if (state === "verified") return <p className="text-body text-ink">Verified. AI requests are allowed for 30 minutes.</p>
  return (
    <div className="flex flex-col gap-2">
      <TurnstileCheck onVerified={() => setState("verified")} onError={(e) => setState(e.message)} />
      {state !== "checking" && <p className="text-small text-danger">{state}</p>}
    </div>
  )
}

const templates = [
  { value: "classic", label: "Classic" },
  { value: "compact", label: "Compact" },
  { value: "spacious", label: "Spacious" },
]

export function DesignCheck() {
  return (
    <PageContainer>
      <PageHeader title="Design check" description="Every component and state, for visual review. Not available in production." />

      <Section title="Colour tokens">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {swatches.map((name) => (
            <li key={name} className="flex items-center gap-2 text-small text-ink">
              <span className="size-6 shrink-0 rounded-tag border border-line" style={{ background: `var(--${name})` }} />
              {name}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Type scale">
        <div className="flex flex-col gap-2">
          <p className="text-hero font-semibold">Marketing hero 44</p>
          <p className="text-page font-semibold">Page title 28</p>
          <p className="text-section font-semibold">Section title 20</p>
          <p className="text-panel font-semibold">Panel title 16</p>
          <p className="text-body">Body 15. A calm tool for tailoring a CV to one job description.</p>
          <p className="text-small text-ink-muted">Small and helper text 13</p>
          <p className="text-small font-medium">Label 13 medium</p>
          <p className="text-body tabular-nums">Score 78 of 100, 11 changes</p>
        </div>
      </Section>

      <Section title="Buttons">
        {(["primary", "secondary", "ghost"] as const).map((variant) => (
          <StateRow key={variant} label={variant}>
            <Button variant={variant}>Download DOCX</Button>
            <Button variant={variant} className={HOVER[variant]}>Hover</Button>
            <Button variant={variant} className={FOCUS}>Focus</Button>
            <Button variant={variant} disabled>Disabled</Button>
            <Button variant={variant} size="compact">Compact</Button>
          </StateRow>
        ))}
        <StateRow label="danger">
          <Button variant="danger">Delete CV</Button>
        </StateRow>
        <StateRow label="link">
          <Button variant="link">See how it works</Button>
        </StateRow>
      </Section>

      <Section title="Fields">
        <div className="grid max-w-[720px] gap-6 sm:grid-cols-2">
          <Field id="dc-default" label="Job title" helper="Optional. Used to name the tailored CV.">
            <Input placeholder="Product designer" />
          </Field>
          <Field id="dc-focus" label="Company (focus)">
            <Input defaultValue="Acme Ltd" className={FOCUS} />
          </Field>
          <Field id="dc-disabled" label="Email (disabled)">
            <Input disabled defaultValue="jane@example.com" />
          </Field>
          <Field id="dc-error" label="End date" error="End date is before the start date. Choose a later month or tick Present.">
            <Input defaultValue="Jan 2020" />
          </Field>
          <div className="sm:col-span-2">
            <Field id="dc-textarea" label="Job description" helper="Paste the full job post, including requirements.">
              <Textarea />
            </Field>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Template</Label>
            <Select defaultValue="classic" items={templates}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {templates.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-3">
            <Label className="flex items-center gap-2 font-normal">
              <Checkbox defaultChecked /> I have this skill
            </Label>
            <Label className="flex items-center gap-2 font-normal">
              <Checkbox /> Not checked
            </Label>
            <Label className="flex items-center gap-2 font-normal">
              <Switch defaultChecked /> Present
            </Label>
          </div>
        </div>
      </Section>

      <Section title="Tags">
        <div className="flex flex-wrap gap-2">
          <Badge>Figma</Badge>
          <Badge variant="success"><CircleCheck aria-hidden />Matched</Badge>
          <Badge variant="warning"><TriangleAlert aria-hidden />Missing</Badge>
          <Badge variant="danger"><TriangleAlert aria-hidden />Flagged</Badge>
        </div>
      </Section>

      <Section title="Tabs and accordion">
        <Tabs defaultValue="content" className="max-w-[560px]">
          <TabsList>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="job">Job</TabsTrigger>
            <TabsTrigger value="review" disabled>Review</TabsTrigger>
          </TabsList>
          <TabsContent value="content">
            <Accordion className="rounded-panel border border-line bg-surface px-4">
              <AccordionItem value="exp">
                <AccordionTrigger>
                  Experience <span className="text-small font-normal text-ink-muted tabular-nums">3 entries</span>
                </AccordionTrigger>
                <AccordionContent>Entries open here, in place.</AccordionContent>
              </AccordionItem>
              <AccordionItem value="edu">
                <AccordionTrigger>
                  Education <span className="text-small font-normal text-ink-muted tabular-nums">1 entry</span>
                </AccordionTrigger>
                <AccordionContent>Entries open here, in place.</AccordionContent>
              </AccordionItem>
            </Accordion>
          </TabsContent>
          <TabsContent value="job">The job description goes here.</TabsContent>
        </Tabs>
      </Section>

      <Section title="Overlays and feedback">
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger render={<Button />}>Delete CV</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete this CV?</DialogTitle>
                <DialogDescription>It is removed from this browser and cannot be recovered.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button />}>Keep CV</DialogClose>
                <DialogClose render={<Button variant="danger" />}>Delete CV</DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Popover>
            <PopoverTrigger render={<Button />}>How this is calculated</PopoverTrigger>
            <PopoverContent>Required keywords count twice as much as preferred ones.</PopoverContent>
          </Popover>
          <Tooltip>
            <TooltipTrigger render={<Button variant="ghost" />}>Hover for tooltip</TooltipTrigger>
            <TooltipContent>Suggested rewrite. Check it matches your real experience.</TooltipContent>
          </Tooltip>
          <Button onClick={() => toast.success("Change accepted", { action: { label: "Undo", onClick: () => {} } })}>
            Show toast
          </Button>
        </div>
        <div className="mt-6 flex max-w-[400px] flex-col gap-2" aria-hidden>
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </Section>

      <Section title="Bot check">
        <BotCheckDemo />
      </Section>

      <Section title="Paper and keyword mark">
        <div className="bg-canvas p-6">
          <article className="mx-auto max-w-[560px] rounded-paper bg-paper p-10 font-paper text-paper-ink shadow-paper">
            <p className="text-[22px] font-bold">Jane Doe</p>
            <p className="text-[13px]">jane@example.com, London</p>
            <p className="mt-4 border-b border-paper-ink pb-0.5 text-[14px] font-bold">Experience</p>
            <ul className="mt-2 list-disc pl-5 text-[13px] leading-[1.4]">
              <li>Led the <mark className="bg-mark text-paper-ink">Figma</mark> redesign of the onboarding flow.</li>
              <li>Ran weekly <mark className="bg-mark text-paper-ink">user research</mark> sessions with customers.</li>
            </ul>
          </article>
        </div>
      </Section>
    </PageContainer>
  )
}
