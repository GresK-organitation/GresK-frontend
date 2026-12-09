import { NextResponse } from "next/server"
import { getMockMusicDna } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

export async function GET(request: Request) {
  const userId = getUserId(request)
  const dna = getMockMusicDna(userId)
  if (!dna) return new NextResponse(null, { status: 204 })
  return NextResponse.json(dna)
}
