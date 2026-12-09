import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const from = searchParams.get("from") ?? ""
  const to = searchParams.get("to") ?? ""
  const typesParam = searchParams.get("types")
  const allowedTypes = typesParam ? typesParam.split(",") : null

  // Entradas de agenda en el rango
  const agendaItems = store.agenda
    .filter((entry) => {
      if (allowedTypes && !allowedTypes.includes(entry.type)) return false
      if (!entry.startAt) return !from && !to // TASK sin fecha: incluir siempre
      const date = entry.startAt.slice(0, 10)
      if (from && date < from) return false
      if (to && date > to) return false
      return true
    })
    .map((entry) => ({
      id: entry.id,
      source: "AGENDA",
      type: entry.type,
      title: entry.title,
      startAt: entry.startAt,
      endAt: entry.endAt,
      allDay: entry.allDay,
      completed: entry.completed,
      color: entry.color,
      label: entry.label,
      seriesId: entry.seriesId,
      reminderMinutesBefore: entry.reminderMinutesBefore,
      genre: null,
      city: null,
      venue: null,
      soldPercentage: 0,
    }))

  // Eventos GresK del promotor en el rango (si se pide GRESK_EVENT o sin filtro)
  const includeGresK = !allowedTypes || allowedTypes.includes("GRESK_EVENT")
  const gresKItems = includeGresK
    ? store.events
        .filter((ev) => {
          if (!ev.eventDate) return false
          const date = ev.eventDate.slice(0, 10)
          if (from && date < from) return false
          if (to && date > to) return false
          return true
        })
        .map((ev) => {
          const soldPct =
            ev.totalCapacity > 0
              ? Math.round(((ev.totalCapacity - ev.availableCapacity) / ev.totalCapacity) * 100)
              : 0
          return {
            id: ev.id,
            source: "GRESK_EVENT",
            type: "GRESK_EVENT",
            title: ev.title,
            startAt: ev.eventDate,
            endAt: null,
            allDay: false,
            completed: false,
            color: null,
            label: null,
            seriesId: null,
            reminderMinutesBefore: null,
            genre: ev.genres[0] ?? null,
            city: ev.city,
            venue: ev.venue,
            soldPercentage: soldPct,
          }
        })
    : []

  // Mezclar y ordenar cronológicamente
  const items = [...agendaItems, ...gresKItems].sort((a, b) => {
    if (!a.startAt) return 1
    if (!b.startAt) return -1
    return a.startAt.localeCompare(b.startAt)
  })

  return NextResponse.json({ items })
}
