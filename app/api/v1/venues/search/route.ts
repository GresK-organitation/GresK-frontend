import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"
import type { VenueSearchResult } from "@/lib/api/venues"

// Mock: combina el catálogo propio con una sugerencia sintética "externa" (no hay
// integración real con Google Places en este entorno) para poder probar el flujo
// de alta de un recinto nuevo con externalPlaceId.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = (searchParams.get("q") ?? "").trim()
  if (q.length < 2) return NextResponse.json([])

  const qLower = q.toLowerCase()
  const catalogMatches = store.venues
    .filter((v) => v.name.toLowerCase().includes(qLower) || v.street.toLowerCase().includes(qLower) || v.city.toLowerCase().includes(qLower))
    .map((v) => ({
      existingVenueId: v.id,
      externalPlaceId: v.externalPlaceId ?? `mock-place-${v.id}`,
      name: v.name,
      street: v.street,
      city: v.city,
      country: v.country,
      latitude: v.latitude,
      longitude: v.longitude,
      alreadyInCatalog: true,
    }))

  const exactNameMatch = catalogMatches.some((m) => m.name.toLowerCase() === qLower)
  const results: VenueSearchResult[] = [...catalogMatches]
  if (!exactNameMatch) {
    results.push({
      existingVenueId: null,
      externalPlaceId: `mock-place-new-${Buffer.from(qLower).toString("hex").slice(0, 16)}`,
      name: q,
      street: "Dirección sin verificar",
      city: "Barcelona",
      country: "España",
      latitude: 41.3874,
      longitude: 2.1686,
      alreadyInCatalog: false,
    })
  }

  return NextResponse.json(results)
}
