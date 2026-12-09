import { NextResponse } from "next/server"
import { store, toVenueResponse, type MockEvacuationPlan } from "@/lib/mock-server-store"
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

  const payload = await request.json().catch(() => null) as Partial<MockEvacuationPlan> | null
  if (!payload?.documentAssetId || !payload.lastReviewedAt) {
    return NextResponse.json({ error: "documentAssetId y lastReviewedAt son obligatorios" }, { status: 400 })
  }

  const updated = store.updateVenue(id, {
    evacuationPlan: {
      documentAssetId: payload.documentAssetId,
      certifiedCapacity: payload.certifiedCapacity ?? null,
      lastReviewedAt: payload.lastReviewedAt,
      reviewedBy: payload.reviewedBy ?? null,
    },
  })
  return NextResponse.json(toVenueResponse(updated!))
}
