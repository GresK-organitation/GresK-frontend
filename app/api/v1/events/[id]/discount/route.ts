import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

type Params = { params: Promise<{ id: string }> }

// Versión simulada: el descuento se aplica al guardar, sin programación ni caducidad.
export async function PUT(request: Request, { params }: Params) {
  const { id } = await params
  const { price, startsHoursBefore } = (await request.json()) as { price: number; startsHoursBefore: number | null }
  const event = store.events.find((e) => e.id === id)
  if (!event) return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 })
  if (!(price > 0 && price < event.amount)) {
    return NextResponse.json({ error: "El precio rebajado tiene que ser mayor que 0 y menor que el original" }, { status: 400 })
  }
  return NextResponse.json(store.updateEvent(id, {
    flashDealEnabled: true,
    flashDealApplied: true,
    flashDealHoursThreshold: startsHoursBefore,
    flashDealDiscountPercent: Math.round((1 - price / event.amount) * 100),
    discountedAmount: price,
  }))
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params
  const updated = store.updateEvent(id, {
    flashDealEnabled: false,
    flashDealApplied: false,
    flashDealHoursThreshold: null,
    flashDealDiscountPercent: null,
    discountedAmount: null,
  })
  if (!updated) return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 })
  return NextResponse.json(updated)
}
