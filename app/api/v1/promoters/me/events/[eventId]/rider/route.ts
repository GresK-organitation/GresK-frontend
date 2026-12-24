import { NextRequest, NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params
  const versions = store.riderVersions
    .filter((v) => v.eventId === eventId && v.promoterId === "mock-promoter-id" && v.confirmedAt)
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

  const before: Record<string, unknown> = prevVersion?.riderData ?? {}
  const diffFromPrev = prevVersion && {
    added: Object.keys(riderData).filter((key) => !(key in before)).map((key) => `${key}: ${riderData[key]}`),
    removed: Object.keys(before).filter((key) => !(key in riderData)).map((key) => `${key}: ${before[key]}`),
    modified: Object.keys(riderData)
      .filter((key) => key in before && before[key] !== riderData[key])
      .map((key) => ({ field: key, oldValue: String(before[key]), newValue: String(riderData[key]) })),
  }

  const newVersion = {
    id: `rider-version-${Date.now()}`,
    eventId,
    promoterId: "mock-promoter-id",
    versionNumber,
    sourceEmailId: null,
    riderData,
    diffFromPrev,
    createdBy: "MANUAL" as const,
    notes: notes ?? null,
    createdAt: new Date().toISOString(),
    confirmedAt: new Date().toISOString(),
  }

  store.addRiderVersion(newVersion)
  return NextResponse.json(newVersion)
}
