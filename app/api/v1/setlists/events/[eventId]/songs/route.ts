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
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params
  const userId = getUserId(request)
  if (!userId) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  if (store.getSetlistStatus(eventId) === "CONFIRMED") {
    return NextResponse.json({ error: "El setlist ya está confirmado" }, { status: 422 })
  }

  const body = await request.json().catch(() => null) as
    | { artist?: string; track?: string; spotifyTrackId?: string }
    | null
  if (!body?.artist?.trim() || !body?.track?.trim()) {
    return NextResponse.json({ error: "Faltan campos obligatorios" }, { status: 400 })
  }

  store.proposeSong(eventId, userId, {
    artist: body.artist.trim(),
    track: body.track.trim(),
    spotifyTrackId: body.spotifyTrackId?.trim() || null,
  })

  return NextResponse.json(toSetlistResponse(eventId, userId), { status: 201 })
}
