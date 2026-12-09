import { NextResponse } from "next/server"
import { store, toShowResponse, SHOW_TRANSITIONS } from "@/lib/mock-server-store"
import { randomUUID } from "crypto"

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const show = store.getShowById(id)
  if (!show) return NextResponse.json({ error: "Show no encontrado" }, { status: 404 })

  const transition = SHOW_TRANSITIONS.cancel
  if (!transition.from.includes(show.status)) {
    return NextResponse.json({ error: `No se puede cancelar desde ${show.status}` }, { status: 422 })
  }

  const payload = await request.json().catch(() => null) as { reason?: string } | null

  const fromStatus = show.status
  const now = new Date().toISOString()
  const updated = store.updateShow(id, {
    status: transition.to,
    holdPlacedAt: null,
    holdWindowExpiresAt: null,
    cancellationReason: payload?.reason ?? null,
    updatedAt: now,
  })
  store.addShowTimelineEntry(id, {
    id: randomUUID(), showId: id, type: "STATUS_CHANGE", actor: "system",
    description: `${fromStatus} → ${transition.to}`, relatedParty: null, attachments: [], occurredAt: now,
  })
  return NextResponse.json(toShowResponse(updated!))
}
