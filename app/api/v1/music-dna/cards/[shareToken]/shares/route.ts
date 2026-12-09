import { NextResponse } from "next/server"
import { recordMockMusicDnaCardShare } from "@/lib/mock-server-store"

export async function POST(
  request: Request,
  { params }: { params: Promise<{ shareToken: string }> }
) {
  const { shareToken } = await params
  const body = await request.json().catch(() => ({}))
  const channel = typeof body.channel === "string" ? body.channel : "generic"

  const ok = recordMockMusicDnaCardShare(shareToken, channel)
  if (!ok) return NextResponse.json({ error: "Carta no encontrada" }, { status: 404 })
  return new NextResponse(null, { status: 202 })
}
