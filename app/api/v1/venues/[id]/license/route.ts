import { NextResponse } from "next/server"
import { store, toVenueResponse, type MockLicense } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function isAdmin(request: Request): boolean {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  const roles = (payload?.roles as string[]) ?? []
  return roles.includes("ROLE_ADMIN")
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Requiere rol ADMIN" }, { status: 403 })
  }
  const { id } = await params
  const venue = store.getVenueById(id)
  if (!venue) return NextResponse.json({ error: "Recinto no encontrado" }, { status: 404 })

  const payload = await request.json().catch(() => null) as MockLicense | null
  if (!payload?.licenseNumber || !payload.type || !payload.issuingAuthority || !payload.validFrom || !payload.validUntil) {
    return NextResponse.json({ error: "Faltan campos obligatorios" }, { status: 400 })
  }

  // Alta o renovación: sustituye la licencia existente de ese tipo, si la hay.
  const licenses = [...venue.licenses.filter((l) => l.type !== payload.type), payload]

  const updated = store.updateVenue(id, { licenses })
  return NextResponse.json(toVenueResponse(updated!))
}
