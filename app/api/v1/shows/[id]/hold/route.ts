import { NextResponse } from "next/server"
import { store, toShowResponse, SHOW_TRANSITIONS, HOLD_WINDOW_MS } from "@/lib/mock-server-store"
import { randomUUID } from "crypto"

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const show = store.getShowById(id)
  if (!show) return NextResponse.json({ error: "Show no encontrado" }, { status: 404 })

  const transition = SHOW_TRANSITIONS.hold
  if (!transition.from.includes(show.status)) {
    return NextResponse.json({ error: `No se puede pasar a OPCION_HOLD desde ${show.status}` }, { status: 422 })
  }

  const payload = await request.json().catch(() => null) as { holdDurationHours?: number } | null
  const durationMs = payload?.holdDurationHours ? payload.holdDurationHours * 3600 * 1000 : HOLD_WINDOW_MS

  const now = new Date().toISOString()
  const updated = store.updateShow(id, {
    status: transition.to,
    holdPlacedAt: now,
    holdWindowExpiresAt: new Date(Date.now() + durationMs).toISOString(),
    updatedAt: now,
  })
  store.addShowTimelineEntry(id, {
    id: randomUUID(),
    showId: id,
    type: "STATUS_CHANGE",
    actor: "system",
    description: `${show.status} → ${transition.to}`,
    relatedParty: null,
    attachments: [],
    occurredAt: now,
  })
  return NextResponse.json(toShowResponse(updated!))
}
