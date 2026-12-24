import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params
  const versions = store.riderVersions
    .filter((v) => v.eventId === eventId && v.promoterId === "mock-promoter-id")
    .sort((a, b) => b.versionNumber - a.versionNumber)

  return NextResponse.json({ content: versions, page: 0, size: 100, total: versions.length })
}
