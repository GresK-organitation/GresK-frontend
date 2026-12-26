import { EditorialShell } from "@/components/ui/editorial"
import { PageNotFound } from "@/components/ui/page-states"

export default function NotFound() {
  return (
    <EditorialShell>
      <PageNotFound exit={{ label: "Ir a Explora", href: "/explora" }} />
    </EditorialShell>
  )
}
