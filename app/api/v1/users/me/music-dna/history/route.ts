import { NextResponse } from "next/server"
import { getMockMusicDnaHistory } from "@/lib/mock-server-store"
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
  const limitParam = searchParams.get("limit")
  const limit = limitParam ? Number(limitParam) : undefined
  const history = getMockMusicDnaHistory(userId, limit)
  return NextResponse.json(history)
}
