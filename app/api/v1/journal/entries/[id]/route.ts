import { NextResponse } from "next/server"
import { store, type DatePrecision, type JournalVisibility } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = getUserId(request)
  const entry = store.getJournalEntryById(id, userId)
  if (!entry) return NextResponse.json({ error: "Entrada no encontrada" }, { status: 404 })

  const media = store.getMediaForEntry(id)
  return NextResponse.json({ ...entry, media })
}

interface UpdateJournalEntryBody {
  artistName?: string | null
  artistId?: string | null
  date: string
  datePrecision: DatePrecision
  venueName?: string | null
  city?: string | null
  eventId?: string | null
  notes?: string | null
  criteria?: { label: string; value: number }[]
  genre?: string | null
  visibility: JournalVisibility
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = getUserId(request)
  const body = (await request.json()) as UpdateJournalEntryBody

  if (!body.artistName && !body.artistId) {
    return NextResponse.json({ error: "artistName o artistId es obligatorio" }, { status: 422 })
  }
  if (!body.visibility) {
    return NextResponse.json({ error: "visibility es obligatorio" }, { status: 422 })
  }

  const updated = store.updateJournalEntry(id, userId, {
    artistName: body.artistName ?? null,
    artistId: body.artistId ?? null,
    date: body.date,
    datePrecision: body.datePrecision,
    venueName: body.venueName ?? null,
    city: body.city ?? null,
    eventId: body.eventId ?? null,
    notes: body.notes ?? null,
    criteria: body.criteria ?? [],
    genre: body.genre ?? null,
    visibility: body.visibility,
  })
  if (!updated) return NextResponse.json({ error: "Entrada no encontrada" }, { status: 404 })

  const media = store.getMediaForEntry(id)
  return NextResponse.json({ ...updated, media })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = getUserId(request)
  const deleted = store.deleteJournalEntry(id, userId)
  if (!deleted) return NextResponse.json({ error: "Entrada no encontrada" }, { status: 404 })
  return new Response(null, { status: 204 })
}
