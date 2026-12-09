import { NextResponse } from "next/server"
import { store, toVenueResponse } from "@/lib/mock-server-store"

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const venue = store.getVenueById(id)
  if (!venue) return NextResponse.json({ error: "Recinto no encontrado" }, { status: 404 })

  const updated = store.updateVenue(id, {
    verificationStatus: "VERIFIED",
    verifiedAt: new Date().toISOString(),
  })
  return NextResponse.json(toVenueResponse(updated!))
}
