import { NextResponse } from "next/server"
import { mockPage, store, type MockLogEntryType } from "@/lib/mock-server-store"
import { randomUUID } from "crypto"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const show = store.getShowById(id)
  if (!show) return NextResponse.json({ error: "Show no encontrado" }, { status: 404 })
  const entries = [...show.timeline].sort((a, b) => +new Date(a.occurredAt) - +new Date(b.occurredAt))
  return NextResponse.json(mockPage(entries, new URL(request.url).searchParams))
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const show = store.getShowById(id)
  if (!show) return NextResponse.json({ error: "Show no encontrado" }, { status: 404 })

  const payload = await request.json().catch(() => null) as {
    type?: MockLogEntryType
    actor?: string
    description?: string
    relatedParty?: string
    attachmentAssetIds?: string[]
  } | null
  if (!payload?.type || !payload.actor || !payload.description) {
    return NextResponse.json({ error: "type, actor y description son obligatorios" }, { status: 400 })
  }

  const entry = {
    id: randomUUID(),
    showId: id,
    type: payload.type,
    actor: payload.actor,
    description: payload.description,
    relatedParty: payload.relatedParty ?? null,
    attachments: payload.attachmentAssetIds ?? [],
    occurredAt: new Date().toISOString(),
  }
  store.addShowTimelineEntry(id, entry)
  return NextResponse.json(entry, { status: 201 })
}
