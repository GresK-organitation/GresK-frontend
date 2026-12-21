"use client"

import { useEffect, useMemo, useState } from "react"
import { splitTickets, useEnrichedTickets, useNow } from "@/hooks/use-enriched-tickets"
import { useDiscoveryLog } from "@/hooks/use-discovery-log"
import { getMyJournalEntries, type JournalEntryResponse } from "@/lib/api/journal"
import { getUserAttendedEvents } from "@/lib/api/reviews"
import { buildPoster, type Poster, type PosterJournalEntry, type PosterShow } from "@/lib/profile/poster"
import { totalPages as pagesOf } from "@/lib/api/page"

const JOURNAL_PAGE_SIZE = 100
const JOURNAL_MAX_PAGES = 5

/** "2026-04-05" → 21:00 locales de ese día (evita el desfase de parsear la fecha como UTC). */
function journalTs(date: string): number {
  const [y, m, d] = date.split("-").map(Number)
  return y && m && d ? new Date(y, m - 1, d, 21).getTime() : Date.parse(date)
}

async function loadJournal(): Promise<JournalEntryResponse[]> {
  const all: JournalEntryResponse[] = []
  for (let page = 0; page < JOURNAL_MAX_PAGES; page++) {
    const res = await getMyJournalEntries({ page, size: JOURNAL_PAGE_SIZE })
    all.push(...res.content)
    if (page + 1 >= pagesOf(res)) break
  }
  return all
}

/**
 * Datos del cartel del perfil. Los artistas vistos salen de las entradas de eventos pasados
 * (mismo proxy de "asististe" que `useDescentStats`) y del diario; las valoraciones, de
 * `getUserAttendedEvents`. Cada fuente que falle simplemente no aporta.
 */
export function usePosterData(enabled: boolean, genres: string[] = []): { poster: Poster; loading: boolean } {
  const { tickets, loading: ticketsLoading } = useEnrichedTickets(enabled)
  const { entries: discoveries } = useDiscoveryLog()
  const [journal, setJournal] = useState<JournalEntryResponse[]>([])
  const [ratings, setRatings] = useState<Map<string, number>>(new Map())
  const now = useNow(3_600_000)
  const [extraLoading, setExtraLoading] = useState(enabled)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    Promise.all([
      loadJournal().catch(() => [] as JournalEntryResponse[]),
      getUserAttendedEvents()
        .then((list) => new Map(list.filter((e) => !e.pending && e.overallRating > 0).map((e) => [e.ticketId, e.overallRating])))
        .catch(() => new Map<string, number>()),
    ]).then(([j, r]) => {
      if (cancelled) return
      setJournal(j)
      setRatings(r)
      setExtraLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [enabled])

  const genresKey = genres.join(",")
  const poster = useMemo(() => {
    const shows: PosterShow[] = splitTickets(tickets, now).past.flatMap(({ ticket, event }) =>
      event?.eventDate
        ? [
            {
              eventId: event.id,
              ts: new Date(event.eventDate).getTime(),
              venue: event.venue ?? event.place,
              city: event.city,
              artists: (event.artists ?? []).map((a) => ({ id: a.id, name: a.name })),
              rating: ratings.get(ticket.id) ?? null,
            },
          ]
        : [],
    )
    const entries: PosterJournalEntry[] = journal.map((j) => ({
      ts: journalTs(j.date),
      artistId: j.artistId,
      artistName: j.artistName,
      venue: j.venueName,
      city: j.city,
    }))
    return buildPoster({
      shows,
      journal: entries,
      discoveries: discoveries.map((d) => ({ artistId: d.artistId, at: d.at })),
      genres: genresKey ? genresKey.split(",") : [],
      now,
    })
  }, [tickets, journal, ratings, discoveries, genresKey, now])

  return { poster, loading: enabled && (ticketsLoading || extraLoading) }
}
