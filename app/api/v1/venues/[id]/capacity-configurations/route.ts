import { NextResponse } from "next/server"
import { store, toVenueResponse, type MockCapacityConfiguration, type MockCapacityLayout } from "@/lib/mock-server-store"

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const venue = store.getVenueById(id)
  if (!venue) return NextResponse.json({ error: "Recinto no encontrado" }, { status: 404 })

  const payload = await request.json().catch(() => null) as {
    code?: string
    label?: string
    layout?: MockCapacityLayout
    maxCapacity?: number
  } | null

  if (!payload?.code || !payload.label || !payload.layout) {
    return NextResponse.json({ error: "code, label y layout son obligatorios" }, { status: 400 })
  }
  if (payload.maxCapacity == null || payload.maxCapacity < 1) {
    return NextResponse.json({ error: "maxCapacity debe ser mayor que o igual a 1" }, { status: 400 })
  }

  if (venue.capacityConfigurations.some((c) => c.code === payload.code)) {
    return NextResponse.json({ error: "Ya existe un aforo con ese código" }, { status: 409 })
  }

  const newConfig: MockCapacityConfiguration = {
    code: payload.code,
    label: payload.label,
    layout: payload.layout,
    maxCapacity: payload.maxCapacity,
  }

  const updated = store.updateVenue(id, {
    capacityConfigurations: [...venue.capacityConfigurations, newConfig],
  })
  return NextResponse.json(toVenueResponse(updated!), { status: 201 })
}
