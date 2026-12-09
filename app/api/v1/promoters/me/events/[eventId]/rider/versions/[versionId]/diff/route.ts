import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ eventId: string; versionId: string }> },
) {
  const { eventId, versionId } = await params
  const version = store.riderVersions.find(
    (v) => v.id === versionId && v.eventId === eventId && v.promoterId === "mock-promoter-id",
  )
  if (!version) return NextResponse.json({ error: "Versión no encontrada" }, { status: 404 })
  return NextResponse.json(version)
}
