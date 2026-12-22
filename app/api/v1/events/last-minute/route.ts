import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const now = Date.now()
  const in48h = now + 48 * 3600 * 1000

  const lastMinute = store.events.filter((e) => {
    if (e.status !== "PUBLISHED") return false
    const eventTime = new Date(e.eventDate).getTime()
    return eventTime > now && eventTime < in48h
  })

  const page = parseInt(searchParams.get("page") ?? "0")
  const size = parseInt(searchParams.get("size") ?? "20")
  return NextResponse.json({ content: lastMinute.slice(page * size, (page + 1) * size), page, size, total: lastMinute.length })
}
