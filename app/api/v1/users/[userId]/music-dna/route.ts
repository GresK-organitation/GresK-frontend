import { NextResponse } from "next/server"
import { getMockMusicDna } from "@/lib/mock-server-store"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params
  const dna = getMockMusicDna(userId)
  if (!dna) {
    return NextResponse.json(
      { error: "Este usuario todavía no tiene ADN musical calculado" },
      { status: 404 }
    )
  }
  return NextResponse.json(dna)
}
