"use client"

import Link from "next/link"
import { useReducer, useState, useSyncExternalStore } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { providerInfo } from "@/lib/ai/providers-info"
import { clearConsent, hasConsent } from "@/lib/consent"
import { saveBlob } from "@/lib/export/export-file"
import { useCvStore, useCvStoreHydrated } from "@/store/cvs"
import { useTailorStore } from "@/store/tailor"
import { useAiProvider } from "@/components/security/client-config"

/** Every key TailorCV writes in this browser starts with this prefix. */
const PREFIX = "tailorcv:"
const noSubscribe = () => () => {}

/** SECURITY.md 2.6 and 2.8: the person can take all their data with them, or delete it. */
export function DataSettings() {
  const hydrated = useCvStoreHydrated()
  const count = Object.keys(useCvStore((s) => s.cvs)).length
  const provider = providerInfo(useAiProvider())
  const [confirming, setConfirming] = useState(false)
  // Consent lives in browser storage. `refresh` re-reads it after a change; the server renders "not consented".
  const [, refresh] = useReducer((n: number) => n + 1, 0)
  const consented = useSyncExternalStore(noSubscribe, () => hasConsent(provider.id), () => false)

  function exportAll() {
    const data = {
      app: "TailorCV",
      exportedAt: new Date().toISOString(),
      cvs: Object.values(useCvStore.getState().cvs),
      tailoring: Object.fromEntries(Object.entries(useTailorStore.getState()).filter(([, v]) => typeof v !== "function")),
    }
    saveBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `tailorcv-data-${data.exportedAt.slice(0, 10)}.json`)
    toast.success("Data exported")
  }

  function deleteAll() {
    for (const storage of [localStorage, sessionStorage])
      for (const key of Object.keys(storage)) if (key.startsWith(PREFIX)) storage.removeItem(key)
    useCvStore.setState({ cvs: {} })
    useTailorStore.getState().reset()
    // Resetting the stores writes empty copies back to storage; remove those keys too.
    useCvStore.persist.clearStorage()
    useTailorStore.persist.clearStorage()
    setConfirming(false)
    refresh()
    toast.success("All your data was deleted from this browser")
  }

  return (
    <div className="flex max-w-[720px] flex-col gap-8">
      <section aria-labelledby="data-heading" className="flex flex-col gap-3">
        <h2 id="data-heading" className="text-section font-semibold text-ink">
          Your data
        </h2>
        <p className="max-w-[70ch] text-body text-ink">
          Your CVs and tailoring sessions are stored in this browser, not on TailorCV&apos;s servers. They are not encrypted, so anyone
          who uses this browser profile can open them. On a shared or public computer, delete your data when you&apos;re finished.
        </p>
        <p className="text-small text-ink-muted tabular-nums">
          {hydrated ? `${count} ${count === 1 ? "CV" : "CVs"} stored in this browser.` : "Counting your CVs."}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={exportAll} disabled={!hydrated}>
            Export all my data
          </Button>
          <Button onClick={() => setConfirming(true)}>Delete all my data</Button>
        </div>
        <p className="text-small text-ink-muted">The export is a JSON file with every CV and your current tailoring session.</p>
      </section>

      <section aria-labelledby="ai-heading" className="flex flex-col gap-3">
        <h2 id="ai-heading" className="text-section font-semibold text-ink">
          AI features
        </h2>
        <p className="max-w-[70ch] text-body text-ink">
          AI features send text to {provider.name}, and only when you ask for an AI action.{" "}
          <Link href="/privacy" className="text-primary underline underline-offset-2">
            What is sent and why
          </Link>
          .
        </p>
        {consented ? (
          <div>
            <Button
              onClick={() => {
                clearConsent()
                refresh()
                toast.success("TailorCV will ask again before using AI")
              }}
            >
              Ask before using AI again
            </Button>
          </div>
        ) : (
          <p className="text-small text-ink-muted">TailorCV will ask for your agreement before the next AI action.</p>
        )}
      </section>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete all your data?</DialogTitle>
            <DialogDescription>
              This removes every CV, your tailoring session and your AI settings from this browser. It can&apos;t be undone. Export your
              data first if you want a copy.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button />}>Keep my data</DialogClose>
            <Button variant="danger" onClick={deleteAll}>
              Delete all my data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
