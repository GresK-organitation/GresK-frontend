import { NextResponse } from "next/server"
import { randomUUID } from "crypto"
import { store, type MockJournalEntry, type DatePrecision, type JournalVisibility } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

interface CreateJournalEntryBody {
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
  visibility?: JournalVisibility
}

export async function POST(request: Request) {
  const userId = getUserId(request)
  const body = (await request.json()) as CreateJournalEntryBody

  if (!body.artistName && !body.artistId) {
    return NextResponse.json({ error: "artistName o artistId es obligatorio" }, { status: 422 })
  }
  if (!body.date || !body.datePrecision) {
    return NextResponse.json({ error: "date y datePrecision son obligatorios" }, { status: 400 })
  }

  const now = new Date().toISOString()
  const entry: MockJournalEntry = {
    entryId: randomUUID(),
    userId,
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
    visibility: body.visibility ?? "PRIVATE",
    source: "MANUAL",
    createdAt: now,
    updatedAt: now,
  }

  store.addJournalEntry(entry)
  return NextResponse.json({ ...entry, media: [] }, { status: 201 })
}
