import { NextResponse } from "next/server"
import { store, type ListVisibility } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = getUserId(request)
  const list = store.getCuratedListById(id)
  if (!list) return NextResponse.json({ error: "Lista no encontrada" }, { status: 404 })
  if (list.visibility === "PRIVATE" && list.ownerId !== userId) {
    return NextResponse.json({ error: "No tienes acceso a esta lista" }, { status: 403 })
  }
  return NextResponse.json({ ...list, items: store.getItemsForList(id) })
}

interface UpdateListBody {
  title: string
  description?: string | null
  visibility: ListVisibility
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = getUserId(request)
  const body = (await request.json()) as UpdateListBody

  if (!body.title || !body.title.trim()) {
    return NextResponse.json({ error: "title es obligatorio" }, { status: 400 })
  }
  if (!body.visibility) {
    return NextResponse.json({ error: "visibility es obligatorio" }, { status: 422 })
  }

  const updated = store.updateCuratedList(id, userId, {
    title: body.title,
    description: body.description ?? null,
    visibility: body.visibility,
  })
  if (!updated) return NextResponse.json({ error: "Lista no encontrada" }, { status: 404 })

  return NextResponse.json({ ...updated, items: store.getItemsForList(id) })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = getUserId(request)
  const deleted = store.deleteCuratedList(id, userId)
  if (!deleted) return NextResponse.json({ error: "Lista no encontrada" }, { status: 404 })
  return new Response(null, { status: 204 })
}
