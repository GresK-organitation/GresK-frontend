import type { Metadata } from "next"
import { EditorialShell } from "@/components/ui/editorial"
import { RankingsView, type RankingsParams } from "@/components/fan/tendencias/rankings-view"

export const metadata: Metadata = {
  title: "Rankings · GresK",
  description: "Los artistas, salas y conciertos que más dan que hablar.",
}

export default async function TendenciasPage({ searchParams }: { searchParams: Promise<RankingsParams> }) {
  return (
    <EditorialShell>
      <RankingsView params={await searchParams} />
    </EditorialShell>
  )
}
