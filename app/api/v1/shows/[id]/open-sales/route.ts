import { NextResponse } from "next/server"
import { store, toShowResponse, SHOW_TRANSITIONS } from "@/lib/mock-server-store"
import { randomUUID } from "crypto"

// Ya no crea el Event — solo publica el que ya se creó/actualizó vía
// PUT /shows/{id}/listing (setShowListingDraft). Falla con 422 si el
// promotor no ha completado antes la ficha de venta pública.
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const show = store.getShowById(id)
  if (!show) return NextResponse.json({ error: "Show no encontrado" }, { status: 404 })

  const transition = SHOW_TRANSITIONS["open-sales"]
  if (!transition.from.includes(show.status)) {
    return NextResponse.json({ error: `No se puede abrir venta desde ${show.status}` }, { status: 422 })
  }
  if (!show.linkedMarketplaceEventId) {
    return NextResponse.json({ error: "Completa la ficha de venta pública antes de abrir la venta" }, { status: 422 })
  }

  store.updateEvent(show.linkedMarketplaceEventId, { status: "PUBLISHED" })

  const fromStatus = show.status
  const now = new Date().toISOString()
  const updated = store.updateShow(id, { status: transition.to, updatedAt: now })
  store.addShowTimelineEntry(id, {
    id: randomUUID(),
    showId: id,
    type: "STATUS_CHANGE",
    actor: "system",
    description: `${fromStatus} → ${transition.to} (Event ${show.linkedMarketplaceEventId} publicado)`,
    relatedParty: null,
    attachments: [],
    occurredAt: now,
  })
  return NextResponse.json(toShowResponse(updated!))
}
