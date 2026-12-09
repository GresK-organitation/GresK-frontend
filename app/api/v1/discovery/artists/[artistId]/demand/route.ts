import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string | null {
  const token = (request.headers.get("Authorization") ?? "").replace("Bearer ", "").trim()
  if (!token) return null
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

export async function POST(request: Request, { params }: { params: Promise<{ artistId: string }> }) {
  const { artistId } = await params
  const userId = getUserId(request)
  if (!userId) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  }

  const detail = store.discoveryDetail(artistId)
  if (!detail) {
    return NextResponse.json({ error: "Artista no encontrado" }, { status: 404 })
  }

  // Mock: no hay persistencia real de la ciudad del perfil de usuario todavía,
  // así que se usa el origen del propio artista como aproximación local.
  const city = detail.origin.split(",")[0].trim()
  return NextResponse.json(store.toggleDemand(artistId, userId, city))
}
