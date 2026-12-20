"use client"

import Link from "next/link"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { providerInfo } from "@/lib/ai/providers-info"
import { useAiProvider } from "./client-config"

/**
 * Shown before the first AI action (SECURITY.md 2.4, design.md 5): what is sent, to whom, and that
 * the provider has its own terms. Nothing is sent until the person agrees.
 */
export function AiConsentDialog({ open, onDecide }: { open: boolean; onDecide: (agreed: boolean, remember: boolean) => void }) {
  const provider = providerInfo(useAiProvider())
  const [remember, setRemember] = useState(false)
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onDecide(false, false)}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Before you use AI features</DialogTitle>
          <DialogDescription>
            To analyze a job, suggest changes or read an uploaded CV, TailorCV sends text to {provider.name}, an AI service.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 text-body text-ink">
          <div>
            <p className="font-medium">What is sent</p>
            <ul className="list-disc pl-5 text-small">
              <li>The job description you paste.</li>
              <li>
                Your CV&apos;s content when you ask for suggestions or a cover letter. Your name, contact details, links and photo are left
                out.
              </li>
              <li>The text read from a file you import. The file itself stays on your device.</li>
            </ul>
          </div>
          <div>
            <p className="font-medium">What {provider.name} does with it</p>
            <ul className="list-disc pl-5 text-small">
              {provider.terms.map((t) => (
                <li key={t}>{t}</li>
              ))}
              {provider.policyUrl && (
                <li>
                  {provider.name} has its own terms:{" "}
                  <a href={provider.policyUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                    read them
                  </a>
                  .
                </li>
              )}
            </ul>
          </div>
          <p className="text-small text-ink-muted">
            A Cloudflare check confirms you&apos;re a person. TailorCV doesn&apos;t store your CV on its servers.{" "}
            <Link href="/privacy" className="text-primary underline underline-offset-2">
              Read the privacy page
            </Link>
            .
          </p>
          <Label className="flex items-center gap-2 font-normal">
            <Checkbox checked={remember} onCheckedChange={(on) => setRemember(on === true)} />
            Don&apos;t show this again in this browser
          </Label>
        </div>
        <DialogFooter>
          <Button onClick={() => onDecide(false, false)}>Cancel</Button>
          <Button variant="primary" onClick={() => onDecide(true, remember)}>
            Agree and continue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
