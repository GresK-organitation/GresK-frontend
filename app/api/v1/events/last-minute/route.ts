import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET() {
  const now = Date.now()
  const in48h = now + 48 * 3600 * 1000

  const lastMinute = store.events.filter((e) => {
    if (e.status !== "PUBLISHED") return false
    const eventTime = new Date(e.eventDate).getTime()
    return eventTime > now && eventTime < in48h
  })

  return NextResponse.json(lastMinute)
}
