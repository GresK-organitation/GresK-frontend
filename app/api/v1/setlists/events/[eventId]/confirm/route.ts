import { NextResponse } from "next/server"
import { store, toSetlistResponse } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getAuth(request: Request): { userId: string | null; roles: string[] } {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return {
    userId: (payload?.sub as string) ?? null,
    roles: (payload?.roles as string[]) ?? [],
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params
  const { userId, roles } = getAuth(request)

  if (!roles.includes("ROLE_PROMOTER")) {
    return NextResponse.json({ error: "Requiere rol promotora" }, { status: 403 })
  }

  const current = toSetlistResponse(eventId, userId)
  if (current.songs.length === 0) {
    return NextResponse.json({ error: "El setlist está vacío" }, { status: 422 })
  }

  store.confirmSetlist(eventId)
  return NextResponse.json(toSetlistResponse(eventId, userId))
}
