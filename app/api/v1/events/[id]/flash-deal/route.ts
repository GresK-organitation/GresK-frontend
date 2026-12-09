import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await request.json() as {
    flashDealEnabled: boolean
    flashDealHoursThreshold: number | null
    flashDealDiscountPercent: number | null
  }

  const event = store.events.find((e) => e.id === id)
  if (!event) return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 })

  const discountedAmount =
    body.flashDealEnabled && body.flashDealDiscountPercent
      ? event.amount * (1 - body.flashDealDiscountPercent / 100)
      : null

  const updated = store.updateEvent(id, {
    flashDealEnabled: body.flashDealEnabled,
    flashDealHoursThreshold: body.flashDealHoursThreshold,
    flashDealDiscountPercent: body.flashDealDiscountPercent,
    discountedAmount,
  })

  return NextResponse.json(updated)
}
