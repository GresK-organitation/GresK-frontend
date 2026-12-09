import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const event = store.events.find((e) => e.id === id)
  if (!event) return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 })
  return NextResponse.json(event)
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const event = store.events.find((e) => e.id === id)
  if (!event) return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 })

  const formData = await request.formData()
  const dataBlob = formData.get("data")
  if (!dataBlob || typeof dataBlob === "string") {
    return NextResponse.json({ error: "Missing data part" }, { status: 400 })
  }
  const payload = JSON.parse(await (dataBlob as Blob).text()) as {
    title?: string
    description?: string
    genres?: string[]
    venueId?: string
    price?: number
    totalCapacity?: number
    artistIds?: string[]
  }

  const venue = payload.venueId ? store.getVenueById(payload.venueId) : null
  if (payload.venueId && !venue) {
    return NextResponse.json({ error: "Recinto no encontrado" }, { status: 400 })
  }

  const coverImage = formData.get("coverImage")
  const coverImageUrl = coverImage instanceof Blob
    ? "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=80"
    : event.coverImageUrl

  const artists = payload.artistIds
    ? payload.artistIds
        .map((aid) => store.artists.find((a) => a.id === aid))
        .filter((a): a is NonNullable<typeof a> => !!a)
        .map((a) => ({ id: a.id, name: a.name, imageUrl: a.imageUrl }))
    : undefined

  const updated = store.updateEvent(id, {
    ...(payload.title !== undefined ? { title: payload.title } : {}),
    ...(payload.description !== undefined ? { description: payload.description } : {}),
    ...(payload.genres !== undefined ? { genres: payload.genres } : {}),
    ...(venue ? {
      venueId: venue.id,
      street: venue.street,
      city: venue.city,
      country: venue.country,
      venue: venue.name,
      latitude: venue.latitude,
      longitude: venue.longitude,
    } : {}),
    ...(payload.price !== undefined ? { amount: payload.price } : {}),
    ...(payload.totalCapacity !== undefined
      ? { totalCapacity: payload.totalCapacity, availableCapacity: payload.totalCapacity }
      : {}),
    ...(artists !== undefined ? { artists } : {}),
    coverImageUrl,
  })
  return NextResponse.json(updated)
}
