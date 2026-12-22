import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string | null {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  if (!token) return null
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? null
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params
  const userId = getUserId(request)
  const reviews = store.getReviewsByEvent(eventId, userId)
  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get("page") ?? "0")
  const size = parseInt(searchParams.get("size") ?? "20")
  return NextResponse.json({ content: reviews.slice(page * size, (page + 1) * size), page, size, total: reviews.length })
}
