import { NextResponse } from "next/server"
import { store, toShowResponse, type MockShow } from "@/lib/mock-server-store"
import { randomUUID } from "crypto"

// Crea un nuevo show en BORRADOR con el mismo recinto/aforo y simulador de
// partida que el original — no copia ficha de venta, liquidación ni bitácora.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const source = store.getShowById(id)
  if (!source) return NextResponse.json({ error: "Show no encontrado" }, { status: 404 })

  const payload = await request.json().catch(() => null) as { name?: string } | null
  if (!payload?.name) {
    return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 })
  }

  const now = new Date().toISOString()
  const newId = randomUUID()
  const newShow: MockShow = {
    id: newId,
    promoterId: source.promoterId,
    name: payload.name,
    scheduledDate: null,
    status: "BORRADOR",
    venueBooking: source.venueBooking,
    holdPlacedAt: null,
    holdWindowExpiresAt: null,
    financialSimulation: source.financialSimulation,
    settlement: null,
    linkedMarketplaceEventId: null,
    cancellationReason: null,
    createdAt: now,
    updatedAt: now,
    timeline: [{
      id: randomUUID(), showId: newId, type: "STATUS_CHANGE", actor: "system",
      description: `Show creado en BORRADOR (duplicado de "${source.name}")`,
      relatedParty: null, attachments: [], occurredAt: now,
    }],
  }

  store.addShow(newShow)
  return NextResponse.json(toShowResponse(newShow), { status: 201 })
}
