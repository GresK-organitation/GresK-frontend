import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = getUserId(request)
  const list = store.getCuratedListById(id)
  if (!list) return NextResponse.json({ error: "Lista no encontrada" }, { status: 404 })
  if (list.ownerId !== userId) {
    return NextResponse.json({ error: "Solo el dueño puede modificar la lista" }, { status: 403 })
  }

  const body = (await request.json()) as { itemIds: string[] }
  const reordered = store.reorderListItems(id, body.itemIds ?? [])
  if (!reordered) {
    return NextResponse.json({ error: "itemIds no coincide con los items actuales de la lista" }, { status: 400 })
  }

  return NextResponse.json({ ...list, items: reordered })
}
