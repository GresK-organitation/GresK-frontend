import { NextResponse } from "next/server"
import { store, toShowResponse } from "@/lib/mock-server-store"

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const show = store.getShowById(id)
  if (!show) return NextResponse.json({ error: "Show no encontrado" }, { status: 404 })

  const payload = await request.json().catch(() => null) as {
    venueId?: string
    capacityConfigCode?: string
  } | null
  if (!payload?.venueId || !payload.capacityConfigCode) {
    return NextResponse.json({ error: "venueId y capacityConfigCode son obligatorios" }, { status: 400 })
  }

  const venue = store.getVenueById(payload.venueId)
  if (!venue) return NextResponse.json({ error: "Recinto no encontrado" }, { status: 404 })

  const config = venue.capacityConfigurations.find((c) => c.code === payload.capacityConfigCode)
  if (!config) return NextResponse.json({ error: "Aforo modular no encontrado" }, { status: 404 })

  const updated = store.updateShow(id, {
    venueBooking: {
      venueId: venue.id,
      venueName: venue.name,
      capacityConfigCode: config.code,
      capacityConfigLabel: config.label,
      confirmedCapacity: config.maxCapacity,
      street: venue.street,
      city: venue.city,
      country: venue.country,
      latitude: venue.latitude,
      longitude: venue.longitude,
    },
    updatedAt: new Date().toISOString(),
  })
  return NextResponse.json(toShowResponse(updated!))
}
