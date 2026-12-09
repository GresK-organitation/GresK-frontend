import { NextResponse } from "next/server"
import { store, type DatePrecision, type JournalVisibility } from "@/lib/mock-server-store"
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
  const body = (await request.json()) as { entries: CreateJournalEntryBody[] }

  const { created, failures } = store.bulkCreateJournalEntries(userId, body.entries ?? [])
  const createdWithMedia = created.map((e) => ({ ...e, media: [] }))

  return NextResponse.json({ created: createdWithMedia, failures }, { status: 201 })
}
