"use client"

import { useRouter } from "next/navigation"
import { ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useCvStore } from "@/store/cvs"

export function NewCvMenu() {
  const router = useRouter()
  const createCv = useCvStore((s) => s.createCv)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="primary" />}>
        New CV
        <ChevronDown aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuItem onClick={() => router.push(`/cvs/${createCv()}`)} className="flex-col items-start gap-0">
          <span className="font-medium">Start from scratch</span>
          <span className="text-small text-ink-muted">Fill in each section yourself.</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/cvs/import")} className="flex-col items-start gap-0">
          <span className="font-medium">Upload a CV</span>
          <span className="text-small text-ink-muted">PDF or DOCX, up to 5 MB.</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
