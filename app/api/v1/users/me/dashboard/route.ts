import { NextResponse } from "next/server"
import { decodeJwtPayload } from "@/lib/api/client"
import { store } from "@/lib/mock-server-store"

function getUserId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

const MOCK_USERS: Record<string, { name: string; tier: string; points: number; musicGenres: string[] }> = {
  "mock-user-id": {
    name: "Javier C.",
    tier: "PREMIUM",
    points: 820,
    musicGenres: ["ELECTRONIC", "INDIE", "ROCK"],
  },
  "mock-user-2-id": {
    name: "Ana R.",
    tier: "FREE",
    points: 310,
    musicGenres: ["POP", "REGGAETON", "TRAP"],
  },
}

export async function GET(request: Request) {
  const userId = getUserId(request)
  const user = MOCK_USERS[userId] ?? MOCK_USERS["mock-user-id"]

  const events = store.events
    .filter((e) => e.status === "PUBLISHED")
    .slice(0, 2)
    .map((e) => ({
      id:       e.id,
      title:    e.title,
      location: e.venue ?? e.city ?? "",
      date:     e.eventDate,
      time:     new Date(e.eventDate).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }),
      imageUrl: e.coverImageUrl ?? "",
      category: e.genres.join(" · "),
      price:    String(e.discountedAmount ?? e.amount),
    }))

  return NextResponse.json({
    userId,
    name:        user.name,
    tier:        user.tier,
    points:      user.points,
    avatarUrl:   null,
    musicGenres: user.musicGenres,
    events,
    music:       [],
  })
}
