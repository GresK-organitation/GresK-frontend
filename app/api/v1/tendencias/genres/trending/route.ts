import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const currentFrom = searchParams.get("currentFrom")
  const currentTo = searchParams.get("currentTo")
  const previousFrom = searchParams.get("previousFrom")
  const previousTo = searchParams.get("previousTo")
  const limit = parseInt(searchParams.get("limit") ?? "10")

  if (!currentFrom || !currentTo || !previousFrom || !previousTo) {
    return NextResponse.json(
      { error: "currentFrom, currentTo, previousFrom y previousTo son obligatorios" },
      { status: 400 }
    )
  }

  return NextResponse.json(store.trendingGenres(currentFrom, currentTo, previousFrom, previousTo, limit))
}
