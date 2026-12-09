import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)

  const { content, totalElements, totalPages } = store.discoveryArtists({
    sizeTiers: searchParams.getAll("sizeTiers"),
    city: searchParams.get("city"),
    country: searchParams.get("country"),
    genres: searchParams.getAll("genres"),
    excludeGenres: searchParams.getAll("excludeGenres"),
    liveFilter: searchParams.get("liveFilter"),
    myCity: searchParams.get("myCity"),
    onlyWithReviews: searchParams.get("onlyWithReviews") === "true",
    onlyWithDemandInMyCity: searchParams.get("onlyWithDemandInMyCity") === "true",
    onlyNewOnPlatform: searchParams.get("onlyNewOnPlatform") === "true",
    onlyWithMusicBrainz: searchParams.get("onlyWithMusicBrainz") === "true",
    sort: searchParams.get("sort") ?? "GRESK_SCORE",
    page: parseInt(searchParams.get("page") ?? "0"),
    size: parseInt(searchParams.get("size") ?? "20"),
  })

  const page = parseInt(searchParams.get("page") ?? "0")
  const size = parseInt(searchParams.get("size") ?? "20")

  return NextResponse.json({ content, totalElements, page, size, totalPages })
}
