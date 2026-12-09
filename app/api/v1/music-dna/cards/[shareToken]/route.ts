import { NextResponse } from "next/server"
import { getMockMusicDnaCardByToken } from "@/lib/mock-server-store"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ shareToken: string }> }
) {
  const { shareToken } = await params
  const card = getMockMusicDnaCardByToken(shareToken)
  if (!card) return NextResponse.json({ error: "Carta no encontrada" }, { status: 404 })
  return NextResponse.json(card)
}
