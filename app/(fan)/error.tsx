"use client"

import { EditorialShell } from "@/components/ui/editorial"
import { PageError, type ErrorPageProps } from "@/components/ui/page-states"

export default function Error(props: ErrorPageProps) {
  return (
    <EditorialShell>
      <PageError {...props} exit={{ label: "Ir a Explora", href: "/explora" }} />
    </EditorialShell>
  )
}
