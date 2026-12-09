import { NextResponse } from "next/server"
import { store, toSetlistResponse } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string | null {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  if (!token) return null
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? null
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string; songId: string }> }
) {
  const { eventId, songId } = await params
  const userId = getUserId(request)
  if (!userId) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  if (store.getSetlistStatus(eventId) === "CONFIRMED") {
    return NextResponse.json({ error: "El setlist ya está confirmado" }, { status: 422 })
  }

  const result = store.upvoteSong(eventId, songId, userId)
  if (result === "NOT_FOUND") {
    return NextResponse.json({ error: "Canción no encontrada" }, { status: 404 })
  }
  if (result === "ALREADY_VOTED") {
    return NextResponse.json({ error: "Ya has votado esta canción" }, { status: 409 })
  }

  return NextResponse.json(toSetlistResponse(eventId, userId))
}
