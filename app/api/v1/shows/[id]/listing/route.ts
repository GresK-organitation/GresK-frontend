import { NextResponse } from "next/server"
import { store, toShowResponse, type MockEvent } from "@/lib/mock-server-store"
import { randomUUID } from "crypto"

// Crea o actualiza el Event vinculado en DRAFT — se puede llamar en cualquier
// momento antes de EN_VENTA, no solo tras confirmar. open-sales luego solo publica.
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const show = store.getShowById(id)
  if (!show) return NextResponse.json({ error: "Show no encontrado" }, { status: 404 })

  const formData = await request.formData()
  const dataBlob = formData.get("data")
  if (!dataBlob || typeof dataBlob === "string") {
    return NextResponse.json({ error: "Missing data part" }, { status: 400 })
  }
  const payload = JSON.parse(await (dataBlob as Blob).text()) as {
    genres?: string[]
    ticketPrice?: number
    currency?: string
    totalCapacity?: number
    description?: string
    artistIds?: string[]
  }

  if (!payload.genres || payload.genres.length === 0 || payload.ticketPrice == null || !payload.currency || payload.totalCapacity == null) {
    return NextResponse.json({ error: "genres, ticketPrice, currency y totalCapacity son obligatorios" }, { status: 400 })
  }
  if (!show.venueBooking) {
    return NextResponse.json(
      { error: "El show necesita un recinto asignado antes de completar la ficha de venta" },
      { status: 422 },
    )
  }
  if (payload.totalCapacity < 1) {
    return NextResponse.json({ error: "totalCapacity debe ser mayor que o igual a 1" }, { status: 400 })
  }
  if (payload.totalCapacity > show.venueBooking.confirmedCapacity) {
    return NextResponse.json(
      { error: "El aforo a la venta no puede superar el aforo confirmado del recinto" },
      { status: 422 },
    )
  }

  const artists = (payload.artistIds ?? [])
    .map((aid) => store.artists.find((a) => a.id === aid))
    .filter((a): a is NonNullable<typeof a> => !!a)
    .map((a) => ({ id: a.id, name: a.name, imageUrl: a.imageUrl }))

  const coverImage = formData.get("coverImage")
  const now = new Date().toISOString()

  let eventId = show.linkedMarketplaceEventId
  const existing = eventId ? store.events.find((e) => e.id === eventId) : null

  const coverImageUrl = coverImage instanceof Blob
    ? "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=80"
    : (existing?.coverImageUrl ?? null)

  const vb = show.venueBooking

  if (existing) {
    store.updateEvent(existing.id, {
      genres: payload.genres,
      amount: payload.ticketPrice,
      currency: payload.currency,
      totalCapacity: payload.totalCapacity,
      availableCapacity: payload.totalCapacity,
      venueId: vb.venueId,
      street: vb.street ?? null,
      city: vb.city ?? null,
      country: vb.country ?? null,
      venue: vb.venueName,
      latitude: vb.latitude ?? null,
      longitude: vb.longitude ?? null,
      description: payload.description ?? null,
      artists,
      coverImageUrl,
    })
  } else {
    eventId = randomUUID()
    const newEvent: MockEvent = {
      id: eventId,
      title: show.name,
      promoterId: show.promoterId,
      status: "DRAFT",
      genres: payload.genres,
      description: payload.description ?? null,
      amount: payload.ticketPrice,
      discountedAmount: null,
      currency: payload.currency,
      totalCapacity: payload.totalCapacity,
      availableCapacity: payload.totalCapacity,
      eventDate: show.scheduledDate ?? now,
      revealAt: null,
      createdAt: now,
      venueId: vb.venueId,
      street: vb.street ?? null,
      city: vb.city ?? null,
      country: vb.country ?? null,
      venue: vb.venueName,
      latitude: vb.latitude ?? null,
      longitude: vb.longitude ?? null,
      coverImageUrl,
      artists,
      flashDealEnabled: false,
      flashDealHoursThreshold: null,
      flashDealDiscountPercent: null,
      flashDealApplied: false,
    }
    store.addEvent(newEvent)
  }

  const updated = store.updateShow(id, { linkedMarketplaceEventId: eventId, updatedAt: now })
  if (!existing) {
    store.addShowTimelineEntry(id, {
      id: randomUUID(),
      showId: id,
      type: "NOTE",
      actor: "system",
      description: `Ficha de venta pública creada (Event ${eventId})`,
      relatedParty: null,
      attachments: [],
      occurredAt: now,
    })
  }
  return NextResponse.json(toShowResponse(updated!))
}
