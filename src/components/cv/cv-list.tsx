"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { MoreHorizontal } from "lucide-react"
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { EmptyState } from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { PageHeader } from "@/components/shell/page-header"
import type { Cv } from "@/lib/schema/cv"
import { useCvStore, useCvStoreHydrated } from "@/store/cvs"
import { NewCvMenu } from "./new-cv-menu"

const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" })

export function CvList() {
  const hydrated = useCvStoreHydrated()
  const cvsById = useCvStore((s) => s.cvs)
  const cvs = useMemo(() => Object.values(cvsById).sort((a, b) => b.meta.updatedAt.localeCompare(a.meta.updatedAt)), [cvsById])
  const [renaming, setRenaming] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Cv | null>(null)
  const { duplicateCv, deleteCv, putCv } = useCvStore.getState()

  if (!hydrated)
    return (
      <>
        <PageHeader title="My CVs" />
        <div aria-busy className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      </>
    )

  if (cvs.length === 0)
    return (
      <>
        <PageHeader title="My CVs" />
        <EmptyState action={<NewCvMenu />}>Your CVs are stored in this browser. Create one to get started.</EmptyState>
      </>
    )

  const actions = (cv: Cv) => (
    <RowActions
      cv={cv}
      onRename={() => setRenaming(cv.meta.id)}
      onDuplicate={() => {
        duplicateCv(cv.meta.id)
        toast.success("CV duplicated")
      }}
      onDelete={() => setDeleting(cv)}
    />
  )
  const name = (cv: Cv) =>
    renaming === cv.meta.id ? (
      <RenameForm cv={cv} onDone={() => setRenaming(null)} />
    ) : (
      <Link href={`/cvs/${cv.meta.id}`} className="rounded-tag font-medium text-ink hover:underline">
        {cv.meta.name}
      </Link>
    )
  const role = (cv: Cv) => cv.meta.targetJob?.title || "Not tailored"

  return (
    <>
      <PageHeader title="My CVs" action={<NewCvMenu />} />

      {/* One table for every width; below 640px each row stacks into a list item. */}
      <div className="overflow-hidden rounded-panel border border-line bg-surface">
        <table className="w-full text-left max-sm:block">
          <thead className="bg-surface-sunken text-small font-medium text-ink-muted max-sm:sr-only">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium">Name</th>
              <th scope="col" className="px-4 py-2 font-medium">Target role</th>
              <th scope="col" className="px-4 py-2 font-medium">Last edited</th>
              <th scope="col" className="px-4 py-2 text-right font-medium">Match</th>
              <th scope="col" className="w-12 px-2 py-2"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="max-sm:block">
            {cvs.map((cv) => (
              <tr
                key={cv.meta.id}
                className="border-line hover:bg-surface-sunken/60 not-first:border-t sm:border-t max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:gap-x-2 max-sm:px-4 max-sm:py-3"
              >
                <td className="px-4 py-2.5 max-sm:p-0">{name(cv)}</td>
                <td className="px-4 py-2.5 text-ink-muted max-sm:col-start-1 max-sm:p-0 max-sm:text-small">{role(cv)}</td>
                <td className="px-4 py-2.5 text-ink-muted tabular-nums max-sm:col-start-1 max-sm:p-0 max-sm:text-small">
                  <span className="sm:hidden">Edited </span>
                  {dateFormat.format(new Date(cv.meta.updatedAt))}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums max-sm:hidden">
                  {cv.meta.targetJob?.match !== undefined ? (
                    <span className="text-ink">{cv.meta.targetJob.match}</span>
                  ) : (
                    <span className="text-ink-muted">Not scored</span>
                  )}
                </td>
                <td className="px-2 py-2.5 max-sm:col-start-2 max-sm:row-span-3 max-sm:row-start-1 max-sm:p-0">{actions(cv)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleting?.meta.name}?</DialogTitle>
            <DialogDescription>The CV is removed from this browser. You can undo this for a few seconds.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button />}>Keep CV</DialogClose>
            <Button
              variant="danger"
              onClick={() => {
                if (!deleting) return
                const snapshot = deleting
                deleteCv(snapshot.meta.id)
                setDeleting(null)
                toast("CV deleted", { action: { label: "Undo", onClick: () => putCv(snapshot) } })
              }}
            >
              Delete CV
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function RowActions({ cv, onRename, onDuplicate, onDelete }: { cv: Cv; onRename: () => void; onDuplicate: () => void; onDelete: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-compact" aria-label={`Actions for ${cv.meta.name}`} />}>
        <MoreHorizontal aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem render={<Link href={`/cvs/${cv.meta.id}`} />}>Open</DropdownMenuItem>
        {cv.meta.targetJob && <DropdownMenuItem render={<Link href={`/cvs/${cv.meta.id}/cover-letter`} />}>Cover letter</DropdownMenuItem>}
        <DropdownMenuItem onClick={onRename}>Rename</DropdownMenuItem>
        <DropdownMenuItem onClick={onDuplicate}>Duplicate</DropdownMenuItem>
        <DropdownMenuItem variant="danger" onClick={onDelete}>Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function RenameForm({ cv, onDone }: { cv: Cv; onDone: () => void }) {
  const [value, setValue] = useState(cv.meta.name)
  const renameCv = useCvStore((s) => s.renameCv)
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (value.trim()) {
          renameCv(cv.meta.id, value.trim())
          toast.success("CV renamed")
        }
        onDone()
      }}
    >
      <Input
        aria-label="CV name"
        autoFocus
        maxLength={120}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onDone()}
        className="h-8 w-56"
      />
      <Button type="submit" size="compact">Save name</Button>
      <Button type="button" variant="ghost" size="compact" onClick={onDone}>Cancel</Button>
    </form>
  )
}
