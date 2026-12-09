import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const minReviews = parseInt(searchParams.get("minReviews") ?? "5")
  const limit = parseInt(searchParams.get("limit") ?? "10")

  return NextResponse.json(store.topRatedArtists(minReviews, limit))
}
