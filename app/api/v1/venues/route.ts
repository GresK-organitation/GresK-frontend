import { NextResponse } from "next/server"
import { store, toVenueResponse, type MockVenue } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"
import { randomUUID } from "crypto"

function getPromoterId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-promoter-id"
}

// Catálogo global compartido — ya no filtra por "mis venues".
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get("q")?.trim().toLowerCase()

  let results = store.venues
  if (q) {
    results = results.filter(
      (v) => v.name.toLowerCase().includes(q) || v.city.toLowerCase().includes(q) || v.street.toLowerCase().includes(q)
    )
  }
  const page = parseInt(searchParams.get("page") ?? "0")
  const size = parseInt(searchParams.get("size") ?? "20")
  const content = results.slice(page * size, (page + 1) * size).map(toVenueResponse)
  return NextResponse.json({ content, page, size, total: results.length })
}

export async function POST(request: Request) {
  const promoterId = getPromoterId(request)
  const payload = await request.json().catch(() => null) as {
    name?: string
    street?: string
    city?: string
    country?: string
    latitude?: number
    longitude?: number
    externalPlaceId?: string
  } | null

  if (!payload?.name || !payload.street || !payload.city || !payload.country || payload.latitude == null || payload.longitude == null) {
    return NextResponse.json({ error: "Faltan campos obligatorios" }, { status: 400 })
  }

  // Si ya existe un venue con ese externalPlaceId, se devuelve en vez de duplicar.
  if (payload.externalPlaceId) {
    const existing = store.venues.find((v) => v.externalPlaceId === payload.externalPlaceId)
    if (existing) return NextResponse.json(toVenueResponse(existing))
  }

  const now = new Date().toISOString()
  const newVenue: MockVenue = {
    id: randomUUID(),
    createdByPromoterId: promoterId,
    externalPlaceId: payload.externalPlaceId ?? null,
    name: payload.name,
    street: payload.street,
    city: payload.city,
    country: payload.country,
    latitude: payload.latitude,
    longitude: payload.longitude,
    createdAt: now,
    updatedAt: now,
    active: true,
    capacityConfigurations: [],
    curfewPolicy: null,
    evacuationPlan: null,
    licenses: [],
    loadingDockSpec: null,
    verificationStatus: "PENDING_VERIFICATION",
    verifiedAt: null,
  }

  store.addVenue(newVenue)
  return NextResponse.json(toVenueResponse(newVenue), { status: 201 })
}
