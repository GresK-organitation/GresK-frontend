import { NextResponse } from "next/server"
import { store, toVenueResponse, type MockCurfewPolicy } from "@/lib/mock-server-store"

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const venue = store.getVenueById(id)
  if (!venue) return NextResponse.json({ error: "Recinto no encontrado" }, { status: 404 })

  const payload = await request.json().catch(() => null) as Partial<MockCurfewPolicy> | null
  if (!payload?.hardCutoff) {
    return NextResponse.json({ error: "hardCutoff es obligatorio" }, { status: 400 })
  }

  const updated = store.updateVenue(id, {
    curfewPolicy: {
      hardCutoff: payload.hardCutoff,
      maxDecibels: payload.maxDecibels ?? 0,
      restrictedDays: payload.restrictedDays ?? [],
      notes: payload.notes ?? null,
    },
  })
  return NextResponse.json(toVenueResponse(updated!))
}
