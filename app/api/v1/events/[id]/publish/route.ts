import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function PUT(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const updated = store.updateEvent(id, { status: "PUBLISHED" })
  if (!updated) return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 })
  return NextResponse.json(updated)
}
