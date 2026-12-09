import { NextResponse } from "next/server"
import { store, type ListEntryType } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = getUserId(request)
  const list = store.getCuratedListById(id)
  if (!list) return NextResponse.json({ error: "Lista no encontrada" }, { status: 404 })
  if (list.ownerId !== userId) {
    return NextResponse.json({ error: "Solo el dueño puede modificar la lista" }, { status: 403 })
  }

  const body = (await request.json()) as { entryType: ListEntryType; entryId: string }
  if (body.entryType !== "JOURNAL_ENTRY" && body.entryType !== "VERIFIED_REVIEW") {
    return NextResponse.json({ error: "entryType inválido" }, { status: 400 })
  }

  const { item, error } = store.addListItem(id, body.entryType, body.entryId)
  if (error === "NOT_FOUND") {
    return NextResponse.json({ error: "El elemento referenciado no existe" }, { status: 404 })
  }
  if (error === "DUPLICATE") {
    return NextResponse.json({ error: "Ese elemento ya está en la lista" }, { status: 409 })
  }

  return NextResponse.json(item, { status: 201 })
}
