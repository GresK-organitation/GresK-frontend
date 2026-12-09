import { NextResponse } from "next/server"
import { store, toVenueResponse, type MockLoadingDockSpec } from "@/lib/mock-server-store"

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const venue = store.getVenueById(id)
  if (!venue) return NextResponse.json({ error: "Recinto no encontrado" }, { status: 404 })

  const payload = await request.json().catch(() => null) as Partial<MockLoadingDockSpec> | null
  if (!payload?.windowStart || !payload.windowEnd) {
    return NextResponse.json({ error: "windowStart y windowEnd son obligatorios" }, { status: 400 })
  }

  const updated = store.updateVenue(id, {
    loadingDockSpec: {
      accessHeightMeters: payload.accessHeightMeters ?? null,
      accessWidthMeters: payload.accessWidthMeters ?? null,
      maxVehicleWeightKg: payload.maxVehicleWeightKg ?? null,
      windowStart: payload.windowStart,
      windowEnd: payload.windowEnd,
      dockCount: payload.dockCount ?? null,
      notes: payload.notes ?? null,
    },
  })
  return NextResponse.json(toVenueResponse(updated!))
}
