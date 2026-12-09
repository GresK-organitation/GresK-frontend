import { NextResponse } from "next/server"
import { store, type MockEvent } from "@/lib/mock-server-store"
import { randomUUID } from "crypto"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get("page") ?? "0")
  const size = parseInt(searchParams.get("size") ?? "20")
  const genre = searchParams.get("genre")
  const city = searchParams.get("city")

  let results = store.events.filter((e) => e.status !== "DRAFT")
  if (genre) results = results.filter((e) => e.genres.includes(genre))
  if (city) results = results.filter((e) => e.city === city)

  const total = results.length
  const content = results.slice(page * size, page * size + size)

  return NextResponse.json({ content, total, page, size })
}

export async function POST(request: Request) {
  const formData = await request.formData()
  const dataBlob = formData.get("data")

  if (!dataBlob || typeof dataBlob === "string") {
    return NextResponse.json({ error: "Missing data part" }, { status: 400 })
  }

  const payload = JSON.parse(await (dataBlob as Blob).text()) as {
    title: string
    genres: string[]
    price: number
    currency: string
    totalCapacity: number
    eventDate: string
    revealAt?: string
    venueId: string
    artistIds?: string[]
    flashDealEnabled?: boolean
    flashDealHoursThreshold?: number
    flashDealDiscountPercent?: number
  }

  const venue = store.getVenueById(payload.venueId)
  if (!venue) {
    return NextResponse.json({ error: "Recinto no encontrado" }, { status: 400 })
  }

  const artists = (payload.artistIds ?? [])
    .map((id) => store.artists.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => !!a)
    .map((a) => ({ id: a.id, name: a.name, imageUrl: a.imageUrl }))

  const discountedAmount =
    payload.flashDealEnabled && payload.flashDealDiscountPercent
      ? payload.price * (1 - payload.flashDealDiscountPercent / 100)
      : null

  const newEvent: MockEvent = {
    id: randomUUID(),
    title: payload.title,
    promoterId: "mock-promoter-id",
    status: "DRAFT",
    genres: payload.genres,
    description: null,
    amount: payload.price,
    discountedAmount,
    currency: payload.currency,
    totalCapacity: payload.totalCapacity,
    availableCapacity: payload.totalCapacity,
    eventDate: payload.eventDate,
    revealAt: payload.revealAt ?? null,
    createdAt: new Date().toISOString(),
    venueId: venue.id,
    street: venue.street,
    city: venue.city,
    country: venue.country,
    venue: venue.name,
    latitude: venue.latitude,
    longitude: venue.longitude,
    coverImageUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=80",
    artists,
    flashDealEnabled: payload.flashDealEnabled ?? null,
    flashDealHoursThreshold: payload.flashDealHoursThreshold ?? null,
    flashDealDiscountPercent: payload.flashDealDiscountPercent ?? null,
    flashDealApplied: false,
  }

  store.addEvent(newEvent)
  return NextResponse.json(newEvent, { status: 201 })
}
