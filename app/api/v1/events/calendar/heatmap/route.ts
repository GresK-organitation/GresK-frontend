import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const year = parseInt(searchParams.get("year") ?? "0")
  const month = parseInt(searchParams.get("month") ?? "0")

  if (!year || !month || month < 1 || month > 12) {
    return NextResponse.json({ error: "Invalid year or month" }, { status: 400 })
  }

  type DayData = { count: number; totalOccupation: number }
  const dayMap = new Map<string, DayData>()

  store.events.forEach((e) => {
    const d = new Date(e.eventDate)
    if (d.getUTCFullYear() === year && d.getUTCMonth() + 1 === month) {
      const dateStr = d.toISOString().slice(0, 10)
      const sold = e.totalCapacity - e.availableCapacity
      const occupation =
        e.totalCapacity > 0 ? (sold / e.totalCapacity) * 100 : 0
      const prev = dayMap.get(dateStr) ?? { count: 0, totalOccupation: 0 }
      dayMap.set(dateStr, {
        count: prev.count + 1,
        totalOccupation: prev.totalOccupation + occupation,
      })
    }
  })

  const days = Array.from(dayMap.entries()).map(
    ([date, { count, totalOccupation }]) => ({
      date,
      eventCount: count,
      avgOccupationPercentage: Math.round(totalOccupation / count),
    })
  )

  return NextResponse.json({ year, month, days })
}
