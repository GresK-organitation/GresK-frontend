import { Suspense } from "react"
import { EditorialShell } from "@/components/ui/editorial"
import { RankingsView } from "@/components/tendencias/rankings-view"

export default function TendenciasPage() {
  return (
    <EditorialShell>
      <Suspense fallback={null}>
        <RankingsView />
      </Suspense>
    </EditorialShell>
  )
}
