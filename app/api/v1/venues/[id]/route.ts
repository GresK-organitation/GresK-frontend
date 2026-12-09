import { NextResponse } from "next/server"
import { store, toVenueResponse } from "@/lib/mock-server-store"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const venue = store.getVenueById(id)
  if (!venue) return NextResponse.json({ error: "Recinto no encontrado" }, { status: 404 })
  return NextResponse.json(toVenueResponse(venue))
}
