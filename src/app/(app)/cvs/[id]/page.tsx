import type { Metadata } from "next"
import { Suspense } from "react"
import { CvWorkspace, WorkspaceSkeleton } from "@/components/cv/editor/workspace"

export const metadata: Metadata = { title: "Edit CV" }

export default function CvWorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <Workspace params={params} />
    </Suspense>
  )
}

async function Workspace({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <CvWorkspace id={id} />
}
