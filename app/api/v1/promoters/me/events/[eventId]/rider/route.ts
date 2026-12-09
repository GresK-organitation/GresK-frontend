import { NextRequest, NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params
  const versions = store.riderVersions
    .filter((v) => v.eventId === eventId && v.promoterId === "mock-promoter-id")
    .sort((a, b) => b.versionNumber - a.versionNumber)

  if (versions.length === 0) return new NextResponse(null, { status: 204 })
  return NextResponse.json(versions[0])
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params
  const { riderData, notes } = await req.json()

  const existing = store.riderVersions
    .filter((v) => v.eventId === eventId && v.promoterId === "mock-promoter-id")
    .sort((a, b) => b.versionNumber - a.versionNumber)

  const prevVersion = existing[0] ?? null
  const versionNumber = (prevVersion?.versionNumber ?? 0) + 1

  const diffFromPrev: Record<string, unknown> = {}
  if (prevVersion) {
    for (const key of Object.keys(riderData)) {
      if (prevVersion.riderData[key] !== riderData[key]) {
        diffFromPrev[key] = { from: prevVersion.riderData[key], to: riderData[key] }
      }
    }
  }

  const newVersion = {
    id: `rider-version-${Date.now()}`,
    eventId,
    promoterId: "mock-promoter-id",
    versionNumber,
    sourceEmailId: null,
    riderData,
    diffFromPrev: Object.keys(diffFromPrev).length > 0 ? diffFromPrev : null,
    createdBy: "MANUAL" as const,
    notes: notes ?? null,
    createdAt: new Date().toISOString(),
  }

  store.addRiderVersion(newVersion)
  return NextResponse.json(newVersion)
}
