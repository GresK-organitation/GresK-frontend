import { NextResponse } from "next/server"
import { store, type MockCostLineItem as CostLineItem } from "@/lib/mock-server-store"

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const show = store.getShowById(id)
  if (!show) return NextResponse.json({ error: "Show no encontrado" }, { status: 404 })

  const payload = await request.json().catch(() => null) as {
    costLineItems?: CostLineItem[]
    avgTicketPrice?: number
    expectedSelloutPercent?: number
    currency?: string
  } | null

  if (!payload?.costLineItems || payload.avgTicketPrice == null) {
    return NextResponse.json({ error: "Faltan datos para simular" }, { status: 422 })
  }
  const expectedSelloutPercent = payload.expectedSelloutPercent ?? 100

  const capacity = show.venueBooking?.confirmedCapacity ?? 0
  if (!capacity) {
    return NextResponse.json({ error: "El show todavía no tiene recinto ni aforo asignado" }, { status: 422 })
  }

  const totalFixedCosts = payload.costLineItems
    .filter((c) => c.nature === "FIXED")
    .reduce((sum, c) => sum + c.amount, 0)
  const variableCostPerAttendee = payload.costLineItems
    .filter((c) => c.nature === "VARIABLE_PER_ATTENDEE")
    .reduce((sum, c) => sum + c.amount, 0)

  const contributionMarginPerTicket = payload.avgTicketPrice - variableCostPerAttendee
  const breakEvenAttendees = contributionMarginPerTicket > 0
    ? Math.ceil(totalFixedCosts / contributionMarginPerTicket)
    : capacity
  const breakEvenPercentOfCapacity = (breakEvenAttendees / capacity) * 100

  const projectedAttendance = Math.round(capacity * (expectedSelloutPercent / 100))
  const projectedRevenue = projectedAttendance * payload.avgTicketPrice
  const projectedCosts = totalFixedCosts + projectedAttendance * variableCostPerAttendee
  const projectedProfit = projectedRevenue - projectedCosts
  const marginOfSafetyPercent = projectedAttendance > 0
    ? ((projectedAttendance - breakEvenAttendees) / projectedAttendance) * 100
    : 0

  // Guardamos la última simulación en el show (a diferencia del contrato original,
  // el backend real sí la persiste bajo financialSimulation).
  store.updateShow(id, {
    financialSimulation: {
      costLineItems: payload.costLineItems,
      avgTicketPrice: payload.avgTicketPrice,
      expectedSelloutPercent,
      currency: payload.currency ?? "EUR",
    },
    updatedAt: new Date().toISOString(),
  })

  return NextResponse.json({
    totalFixedCosts,
    variableCostPerAttendee,
    contributionMarginPerTicket,
    breakEvenAttendees,
    breakEvenPercentOfCapacity,
    projectedAttendance,
    projectedRevenue,
    projectedProfit,
    marginOfSafetyPercent,
    viable: projectedProfit > 0 && breakEvenAttendees <= capacity,
  })
}
