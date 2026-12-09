import { NextResponse } from "next/server"
import { store, toShowResponse } from "@/lib/mock-server-store"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const show = store.getShowById(id)
  if (!show) return NextResponse.json({ error: "Show no encontrado" }, { status: 404 })
  return NextResponse.json(toShowResponse(show))
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const show = store.getShowById(id)
  if (!show) return NextResponse.json({ error: "Show no encontrado" }, { status: 404 })

  const payload = await request.json().catch(() => null) as { name?: string; scheduledDate?: string } | null
  if (!payload?.name) {
    return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 })
  }
  const updated = store.updateShow(id, {
    name: payload.name,
    ...(payload.scheduledDate ? { scheduledDate: payload.scheduledDate } : {}),
    updatedAt: new Date().toISOString(),
  })
  return NextResponse.json(toShowResponse(updated!))
}
