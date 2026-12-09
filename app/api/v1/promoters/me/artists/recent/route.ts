import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

// Sugerencias rápidas para el selector de artistas de la ficha de venta:
// los usados más recientemente en eventos del promotor, o su cartera si aún no hay ninguno.
export async function GET() {
  const myEvents = [...store.events]
    .filter((e) => e.promoterId === "mock-promoter-id")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const seen = new Set<string>()
  const recent: { id: string; name: string; imageUrl: string | null }[] = []
  for (const e of myEvents) {
    for (const a of e.artists) {
      if (seen.has(a.id)) continue
      seen.add(a.id)
      recent.push(a)
      if (recent.length >= 8) break
    }
    if (recent.length >= 8) break
  }

  if (recent.length === 0) {
    for (const a of store.artists.filter((a) => a.promoterId === "mock-promoter-id").slice(0, 6)) {
      recent.push({ id: a.id, name: a.name, imageUrl: a.imageUrl })
    }
  }

  return NextResponse.json(recent)
}
