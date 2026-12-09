import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(request: Request, { params }: { params: Promise<{ artistId: string }> }) {
  const { artistId } = await params
  if (!store.discoveryDetail(artistId)) {
    return NextResponse.json({ error: "Artista no encontrado" }, { status: 404 })
  }
  return NextResponse.json(store.artistConnections(artistId))
}
