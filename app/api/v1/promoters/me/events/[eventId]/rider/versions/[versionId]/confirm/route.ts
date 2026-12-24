import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ eventId: string; versionId: string }> },
) {
  const { eventId, versionId } = await params
  const version = store.riderVersions.find((v) => v.id === versionId && v.eventId === eventId)
  if (!version) return NextResponse.json({ code: "RIDER_VERSION_NOT_FOUND" }, { status: 404 })

  version.confirmedAt ??= new Date().toISOString()
  return NextResponse.json(version)
}
