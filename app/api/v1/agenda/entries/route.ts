import { NextResponse } from "next/server"
import { store, type MockAgendaEntry } from "@/lib/mock-server-store"
import { randomUUID } from "crypto"

export async function GET() {
  return NextResponse.json(store.agenda)
}

export async function POST(request: Request) {
  const body = await request.json()

  const entry: MockAgendaEntry = {
    id: randomUUID(),
    promoterId: "mock-promoter-id",
    type: body.type,
    title: body.title,
    description: body.description ?? null,
    startAt: body.startAt ?? null,
    endAt: body.endAt ?? null,
    allDay: body.allDay ?? false,
    completed: false,
    color: body.color ?? null,
    label: body.label ?? null,
    seriesId: body.recurrenceFrequency ? randomUUID() : null,
    reminderMinutesBefore: body.reminderMinutesBefore ?? null,
    linkedEntityType: body.linkedEntityType ?? null,
    linkedEntityId: body.linkedEntityId ?? null,
    recurrenceFrequency: body.recurrenceFrequency ?? null,
    recurrenceInterval: body.recurrenceInterval ?? null,
    recurrenceCount: body.recurrenceCount ?? null,
    recurrenceUntil: body.recurrenceUntil ?? null,
    recurrenceByDay: body.recurrenceByDay ?? null,
    recurrenceByMonthDay: body.recurrenceByMonthDay ?? null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  store.addAgendaEntry(entry)
  return NextResponse.json(entry, { status: 201 })
}
