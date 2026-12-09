import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

export async function GET(request: Request) {
  const userId = getUserId(request)
  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get("page") ?? "0")
  const size = parseInt(searchParams.get("size") ?? "20")
  const artistId = searchParams.get("artistId")
  const genre = searchParams.get("genre")
  const dateFrom = searchParams.get("dateFrom")
  const dateTo = searchParams.get("dateTo")

  const { content, totalElements, totalPages } = store.listJournalEntriesByUser(
    userId,
    { artistId, genre, dateFrom, dateTo },
    page,
    size
  )
  const withMedia = content.map((e) => ({ ...e, media: store.getMediaForEntry(e.entryId) }))

  return NextResponse.json({ content: withMedia, totalElements, page, size, totalPages })
}
