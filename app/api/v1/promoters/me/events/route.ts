import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET() {
  const myEvents = store.events.filter((e) => e.promoterId === "mock-promoter-id")

  const result = myEvents.map((e) => ({
    id: e.id,
    title: e.title,
    eventDate: e.eventDate,
    venue: e.venue,
    city: e.city,
    status: e.status,
    totalCapacity: e.totalCapacity,
    ticketsSold: e.totalCapacity - e.availableCapacity,
    revenue: (e.totalCapacity - e.availableCapacity) * e.amount,
    price: e.discountedAmount ?? e.amount,
    basePrice: e.amount,
    genre: e.genres[0] ?? "",
    coverImageUrl: e.coverImageUrl,
    conversionRate: null,
    avgRating: 0,
    flashDealEnabled: e.flashDealEnabled,
    flashDealHoursThreshold: e.flashDealHoursThreshold,
    flashDealDiscountPercent: e.flashDealDiscountPercent,
    flashDealApplied: e.flashDealApplied,
    flashDealPrice: e.discountedAmount,
  }))

  return NextResponse.json(result)
}
