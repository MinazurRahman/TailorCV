import type { Metadata } from "next"
import { Suspense } from "react"
import { ExportWorkspace } from "@/components/cv/export/export-workspace"
import { WorkspaceSkeleton } from "@/components/cv/workspace-frame"

export const metadata: Metadata = { title: "Export CV" }

export default function ExportPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <Workspace params={params} />
    </Suspense>
  )
}

async function Workspace({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ExportWorkspace id={id} />
}
