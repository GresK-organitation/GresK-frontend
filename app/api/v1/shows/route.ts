import { NextResponse } from "next/server"
import { mockPage, store, toShowResponse, type MockShow } from "@/lib/mock-server-store"
import { randomUUID } from "crypto"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get("status")

  let shows = store.shows.filter((s) => s.promoterId === "mock-promoter-id")
  if (status) shows = shows.filter((s) => s.status === status)

  return NextResponse.json(mockPage(shows.map(toShowResponse), searchParams))
}

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null) as { name?: string; tentativeDate?: string } | null
  if (!payload?.name) {
    return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 })
  }

  const now = new Date().toISOString()
  const showId = randomUUID()
  const newShow: MockShow = {
    id: showId,
    promoterId: "mock-promoter-id",
    name: payload.name,
    scheduledDate: payload.tentativeDate ?? null,
    status: "BORRADOR",
    venueBooking: null,
    holdPlacedAt: null,
    holdWindowExpiresAt: null,
    financialSimulation: null,
    settlement: null,
    linkedMarketplaceEventId: null,
    cancellationReason: null,
    createdAt: now,
    updatedAt: now,
    timeline: [{
      id: randomUUID(), showId, type: "STATUS_CHANGE", actor: "system",
      description: "Show creado en BORRADOR", relatedParty: null, attachments: [], occurredAt: now,
    }],
  }

  store.addShow(newShow)
  return NextResponse.json(toShowResponse(newShow), { status: 201 })
}
