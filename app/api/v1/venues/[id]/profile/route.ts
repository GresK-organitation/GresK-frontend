import { NextResponse } from "next/server"
import { store, type MockVenueProfile } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getPromoterId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-promoter-id"
}

function toResponse(profile: MockVenueProfile) {
  return {
    contactName: profile.contactName,
    contactPhone: profile.contactPhone,
    contactEmail: profile.contactEmail,
    internalNotes: profile.internalNotes,
    tags: profile.tags,
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const promoterId = getPromoterId(request)
  const profile = store.getVenueProfile(id, promoterId)
  if (!profile) return NextResponse.json({ error: "Perfil no encontrado" }, { status: 404 })
  return NextResponse.json(toResponse(profile))
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const venue = store.getVenueById(id)
  if (!venue) return NextResponse.json({ error: "Recinto no encontrado" }, { status: 404 })

  const promoterId = getPromoterId(request)
  const payload = await request.json().catch(() => ({})) as {
    contactName?: string
    contactPhone?: string
    contactEmail?: string
    internalNotes?: string
    tags?: string[]
  }

  const profile: MockVenueProfile = {
    venueId: id,
    promoterId,
    contactName: payload.contactName ?? null,
    contactPhone: payload.contactPhone ?? null,
    contactEmail: payload.contactEmail ?? null,
    internalNotes: payload.internalNotes ?? null,
    tags: payload.tags ?? [],
  }
  store.setVenueProfile(profile)
  return NextResponse.json(toResponse(profile))
}
