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
  { params }: { params: Promise<{ id: string; itemId: string }> }
) {
  const { id, itemId } = await params
  const userId = getUserId(request)
  const list = store.getCuratedListById(id)
  if (!list) return NextResponse.json({ error: "Lista no encontrada" }, { status: 404 })
  if (list.ownerId !== userId) {
    return NextResponse.json({ error: "Solo el dueño puede modificar la lista" }, { status: 403 })
  }

  const removed = store.removeListItem(id, itemId)
  if (!removed) return NextResponse.json({ error: "Item no encontrado" }, { status: 404 })
  return new Response(null, { status: 204 })
}
