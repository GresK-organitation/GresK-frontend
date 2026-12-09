import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET() {
  const myEvents = store.events.filter((e) => e.promoterId === "mock-promoter-id")
  const published = myEvents.filter((e) => e.status === "PUBLISHED")

  const totalRevenue = published.reduce((sum, e) => {
    const sold = e.totalCapacity - e.availableCapacity
    return sum + sold * e.amount
  }, 0)

  const totalAttendees = published.reduce(
    (sum, e) => sum + (e.totalCapacity - e.availableCapacity),
    0
  )

  const sellThrough =
    published.length > 0
      ? (published.reduce(
          (sum, e) =>
            sum +
            (e.totalCapacity > 0
              ? ((e.totalCapacity - e.availableCapacity) / e.totalCapacity) * 100
              : 0),
          0
        ) /
          published.length)
      : 0

  return NextResponse.json({
    name: "GresK Promoter",
    logoUrl: null,
    description: null,
    street: null,
    city: null,
    country: null,
    musicalGenres: [],
    totalRevenue: Math.round(totalRevenue),
    totalEvents: myEvents.length,
    averageRating: 4.7,
    totalAttendees,
    sellThrough: Math.round(sellThrough),
    activeEvents: published.length,
    pendingEvents: myEvents.filter((e) => e.status === "DRAFT").length,
    avgTicketPrice:
      myEvents.length > 0
        ? Math.round(myEvents.reduce((s, e) => s + e.amount, 0) / myEvents.length)
        : 0,
  })
}
