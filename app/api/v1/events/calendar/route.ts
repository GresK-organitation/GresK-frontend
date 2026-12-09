import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const from = searchParams.get("from")
  const to = searchParams.get("to")

  if (!from || !to) {
    return NextResponse.json({ error: "Missing from or to" }, { status: 400 })
  }

  const fromMs = new Date(from + "T00:00:00Z").getTime()
  const toMs = new Date(to + "T23:59:59Z").getTime()

  const events = store.events
    .filter((e) => {
      const ms = new Date(e.eventDate).getTime()
      return ms >= fromMs && ms <= toMs
    })
    .map((e) => {
      const sold = e.totalCapacity - e.availableCapacity
      const soldPercentage =
        e.totalCapacity > 0 ? Math.round((sold / e.totalCapacity) * 100) : 0
      return {
        id: e.id,
        title: e.title,
        eventDate: e.eventDate,
        status: e.status,
        soldPercentage,
        genre: e.genres[0] ?? null,
        city: e.city,
        venue: e.venue,
      }
    })

  return NextResponse.json({ events, totalCount: events.length })
}
