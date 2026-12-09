import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function PATCH(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const entry = store.agenda.find((e) => e.id === id)
  if (!entry) return NextResponse.json({ error: "Not found" }, { status: 404 })
  if (entry.type !== "TASK") {
    return NextResponse.json({ error: "Solo las tareas pueden completarse" }, { status: 422 })
  }
  if (entry.completed) {
    return NextResponse.json({ error: "La tarea ya estaba completada" }, { status: 422 })
  }
  const updated = store.updateAgendaEntry(id, { completed: true })
  return NextResponse.json(updated)
}
