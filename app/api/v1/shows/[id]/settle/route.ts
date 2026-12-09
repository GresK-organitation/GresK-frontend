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

  const transition = SHOW_TRANSITIONS.settle
  if (!transition.from.includes(show.status)) {
    return NextResponse.json({ error: `No se puede liquidar desde ${show.status}` }, { status: 422 })
  }

  const payload = await request.json().catch(() => null) as {
    actualAttendance?: number
    actualRevenue?: number
    actualCosts?: number
  } | null
  if (payload?.actualRevenue == null || payload?.actualCosts == null) {
    return NextResponse.json({ error: "actualRevenue y actualCosts son obligatorios" }, { status: 400 })
  }

  const fromStatus = show.status
  const now = new Date().toISOString()
  const updated = store.updateShow(id, {
    status: transition.to,
    settlement: {
      actualAttendance: payload.actualAttendance ?? null,
      actualRevenue: payload.actualRevenue,
      actualCosts: payload.actualCosts,
      netResult: payload.actualRevenue - payload.actualCosts,
      settledAt: now,
    },
    updatedAt: now,
  })
  store.addShowTimelineEntry(id, {
    id: randomUUID(), showId: id, type: "STATUS_CHANGE", actor: "system",
    description: `${fromStatus} → ${transition.to}`, relatedParty: null, attachments: [], occurredAt: now,
  })
  return NextResponse.json(toShowResponse(updated!))
}
