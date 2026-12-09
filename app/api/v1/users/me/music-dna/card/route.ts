import { NextResponse } from "next/server"
import { generateMockMusicDnaCard } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

export async function POST(request: Request) {
  const userId = getUserId(request)
  const card = generateMockMusicDnaCard(userId)
  if (!card) {
    return NextResponse.json(
      { error: "Necesitas más datos para generar tu carta de ADN musical" },
      { status: 409 },
    )
  }
  return NextResponse.json({
    shareToken: card.shareToken,
    imageUrl: card.imageUrl,
    shareUrl: `${new URL(request.url).origin}/adn-musical/${card.shareToken}`,
  })
}
