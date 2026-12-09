import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const from = searchParams.get("from")
  const to = searchParams.get("to")
  const limit = parseInt(searchParams.get("limit") ?? "10")

  return NextResponse.json(store.highestSellThroughEvents(from, to, limit))
}
