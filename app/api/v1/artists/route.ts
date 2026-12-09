import { NextResponse } from "next/server"
import { store, type MockArtist } from "@/lib/mock-server-store"
import { randomUUID } from "crypto"

export async function POST(request: Request) {
  const formData = await request.formData()
  const dataBlob = formData.get("data")

  if (!dataBlob || typeof dataBlob === "string") {
    return NextResponse.json({ error: "Missing data part" }, { status: 400 })
  }

  const payload = JSON.parse(await (dataBlob as Blob).text()) as {
    name: string
    origin: string
    genres: string[]
    bio?: string
    status?: string
    fee?: string | null
    followers?: string | null
    tags?: string[]
    contact?: string
    instagramUrl?: string | null
    spotifyUrl?: string | null
  }

  const newArtist: MockArtist = {
    id: randomUUID(),
    promoterId: "mock-promoter-id",
    name: payload.name,
    origin: payload.origin,
    genres: payload.genres,
    imageUrl: "https://images.unsplash.com/photo-1511367461989-f85a21fda167?w=400&q=80",
    bio: payload.bio ?? null,
    status: payload.status ?? "AVAILABLE",
    fee: payload.fee ?? null,
    followers: payload.followers ?? null,
    tags: payload.tags ?? [],
    contact: payload.contact ?? "",
    instagramUrl: payload.instagramUrl ?? null,
    spotifyUrl: payload.spotifyUrl ?? null,
    eventsPlayed: 0,
    avgRating: 0,
    createdAt: new Date().toISOString(),
    // Perfil de Discovery aún no calculado (el job semanal no ha corrido).
    sizeTier: "NO_SPOTIFY",
    spotifyPopularity: null,
    greskScore: 0,
    greskDemandCount: 0,
    greskVerifiedAttendees: 0,
  }

  store.addArtist(newArtist)
  return NextResponse.json(newArtist, { status: 201 })
}
