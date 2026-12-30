"use client"

import { useEffect, useMemo, useState } from "react"
import { getUserTickets } from "@/lib/api/ticket"
import type { TicketResponse } from "@/lib/api/types/ticket"
import { getEvent } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { isSold, ticketNotice } from "@/lib/tickets/status"

export interface EnrichedTicket {
  ticket: TicketResponse
  event:  EventResponse | null
}

const ES_MONTHS = ["ENE","FEB","MAR","ABR","MAY","JUN","JUL","AGO","SEP","OCT","NOV","DIC"]

// Siempre en la hora local del usuario (igual que `formatEventTime` en las tarjetas de Última hora).
export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2,"0")} ${ES_MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

export function fmtTime(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`
}

/** Un evento sigue "vivo" hasta 8 h después de su hora de inicio (conciertos que acaban de madrugada). */
const EVENT_GRACE_MS = 8 * 60 * 60 * 1000

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

/** Etiqueta de cuenta atrás en lenguaje natural + si el evento es hoy (o ya está en curso). */
export function whenLabel(iso: string | null | undefined, now: number): { label: string; today: boolean } {
  if (!iso) return { label: "Próximamente", today: false }
  const start = new Date(iso)
  const days = Math.round((startOfDay(start) - startOfDay(new Date(now))) / 86_400_000)
  if (start.getTime() <= now) return { label: "En curso · hoy", today: true }
  if (days <= 0) return { label: `Hoy · ${fmtTime(iso)}`, today: true }
  if (days === 1) return { label: "Mañana", today: false }
  return { label: `En ${days} días`, today: false }
}

/** Separa próximas (la más cercana primero) y pasadas (la más reciente primero). */
export function splitTickets(tickets: EnrichedTicket[], now: number) {
  // Sin fecha conocida (evento no cargado) → "próxima": la entrada tiene que seguir siendo accesible.
  const isPast = ({ event }: EnrichedTicket) =>
    !!event?.eventDate && new Date(event.eventDate).getTime() < now - EVENT_GRACE_MS
  const time = ({ event }: EnrichedTicket) =>
    event?.eventDate ? new Date(event.eventDate).getTime() : Number.MAX_SAFE_INTEGER
  const upcoming = tickets.filter((t) => !isPast(t)).sort((a, b) => time(a) - time(b))
  const past = tickets.filter(isPast).sort((a, b) => time(b) - time(a))
  return { upcoming, past }
}

/** Cuánto antes del inicio una entrada pasa a considerarse "de hoy" aunque sea otro día natural. */
const DAY_OF_AHEAD_MS = 6 * 60 * 60 * 1000

/** Entradas que el usuario va a canjear ya: mismo día natural, o empieza en ≤ 6 h, o el evento está en curso. */
export function dayOfTickets(tickets: EnrichedTicket[], now: number): EnrichedTicket[] {
  const { upcoming } = splitTickets(tickets, now)
  return upcoming.filter(({ event }) => {
    if (!event?.eventDate) return false
    const start = new Date(event.eventDate).getTime()
    return start - now <= DAY_OF_AHEAD_MS || startOfDay(new Date(start)) === startOfDay(new Date(now))
  })
}

/** Reloj que se refresca cada `ms` (por defecto un minuto) para etiquetas "hoy / en 3 h". */
export function useNow(ms = 60_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

// Caché de módulo: la píldora global y Mi Noche comparten la misma carga (1 petición por entrada).
const CACHE_TTL_MS = 60_000
let cache: { at: number; data: EnrichedTicket[] } | null = null
let inflight: Promise<EnrichedTicket[]> | null = null

async function fetchEnriched(): Promise<EnrichedTicket[]> {
  const raw = (await getUserTickets()).filter((t) => isSold(t) || ticketNotice(t))
  return Promise.all(
    raw.map(async (ticket) => {
      const event = await getEvent(ticket.eventId).catch(() => null)
      return { ticket, event }
    }),
  )
}

function loadEnriched(): Promise<EnrichedTicket[]> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return Promise.resolve(cache.data)
  inflight ??= fetchEnriched()
    .then((data) => {
      cache = { at: Date.now(), data }
      return data
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}

/**
 * Entradas del usuario con los datos de su evento. `tickets` son las que valen; `others`, las pendientes
 * de pago y las canceladas. `enabled=false` no hace ninguna petición.
 */
export function useEnrichedTickets(enabled = true) {
  const [all, setAll] = useState<EnrichedTicket[]>(() => cache?.data ?? [])
  const [loading, setLoading] = useState(enabled && !cache)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    loadEnriched()
      .then((data) => !cancelled && setAll(data))
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [enabled])

  const tickets = useMemo(() => all.filter(({ ticket }) => isSold(ticket)), [all])
  const others = useMemo(() => all.filter(({ ticket }) => !isSold(ticket)), [all])
  return { tickets, others, loading, error }
}
