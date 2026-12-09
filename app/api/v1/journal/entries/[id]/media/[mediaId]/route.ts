import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; mediaId: string }> }
) {
  const { id, mediaId } = await params
  const userId = getUserId(request)
  const deleted = store.deleteJournalMedia(id, mediaId, userId)
  if (!deleted) return NextResponse.json({ error: "Adjunto no encontrado" }, { status: 404 })
  return new Response(null, { status: 204 })
}
