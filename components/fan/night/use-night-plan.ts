"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { getEvents, getLastMinuteEvents } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { getUserDashboard } from "@/lib/api/user"
import { useGeolocation, distanceMeters, type Coords } from "@/hooks/use-geolocation"
import { useDiscoveryLog } from "@/hooks/use-discovery-log"
import { useNow, type EnrichedTicket } from "@/hooks/use-enriched-tickets"
import { nightHeading, nightIndex, nightPhrase, nightShortLabel, nightStart } from "@/lib/utils/night"
import { genreLabel, likesLabel } from "@/lib/utils/night-query"

/** Noches que cubre "Tu semana" (hoy incluida). */
export const WEEK_NIGHTS = 7
/** Un evento en una noche de duración típica: tras 3 h desde su inicio ya no es "plan". */
export const IN_PROGRESS_MS = 3 * 3_600_000
/** Distancia máxima para proponer algo "antes" o "después" de tu concierto. */
const NEAR_TICKET_METERS = 1500
const HOUR = 3_600_000

export interface PlanItem {
  event: EventResponse
  start: number
  /** Noches desde hoy (0 = esta noche). */
  offset: number
  hasTicket: boolean
  flash: boolean
  discountPercent: number | null
  /** Por qué te lo proponemos ("te gusta el jazz", "lo descubriste"…), o null si no es "para ti". */
  reason: string | null
  /** Distancia a tu concierto de esa noche, si el motivo es ir antes o después. */
  nearTicketMeters: number | null
  /** Distancia desde donde estás (solo si el navegador dio la ubicación real). */
  userMeters: number | null
  /** Relevancia para ordenar ofertas: cuanto más alto, más encaja contigo. */
  score: number
}

export interface NightSummary {
  offset: number
  start: Date
  short: string
  dayNum: number
  heading: string
  phrase: string
  items: PlanItem[]
  tickets: PlanItem[]
  offers: PlanItem[]
  forYou: PlanItem[]
  /** Lo más importante de esa noche en una línea, o null si no hay nada destacado. */
  highlight: string | null
  /** Qué tipo de cosa destaca, para la etiqueta del resumen. */
  kind: "ticket" | "offer" | "forYou" | null
}

export interface WeekSummary {
  title: string
  detail: string
  ticketCount: number
  offerCount: number
  forYouCount: number
}

interface TicketRef {
  eventId: string
  start: number
  night: number
  coords: Coords | null
}

const coordsOf = (e: EventResponse): Coords | null =>
  e.latitude != null && e.longitude != null ? { lat: e.latitude, lng: e.longitude } : null

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/**
 * Todo lo que Mi Noche necesita para la semana: eventos de las próximas 7 noches, ofertas de última
 * hora, tus entradas y los motivos por los que algo es "para ti" (géneros de tu perfil, artistas que
 * descubriste en Explora, cercanía a tu concierto y la recomendación del dashboard).
 */
export function useNightPlan(tickets: EnrichedTicket[]) {
  const now = useNow()
  const { coords, denied } = useGeolocation()
  const { entries } = useDiscoveryLog()
  const [events, setEvents] = useState<EventResponse[] | null>(null)
  const [lastMinute, setLastMinute] = useState<EventResponse[]>([])
  const [genres, setGenres] = useState<string[]>([])
  const [recommendedId, setRecommendedId] = useState<string | null>(null)

  useEffect(() => {
    const t = Date.now()
    getEvents({
      dateFrom: new Date(t - IN_PROGRESS_MS).toISOString(),
      dateTo: nightStart(t, WEEK_NIGHTS).toISOString(),
      size: 100,
    })
      .then(setEvents)
      .catch(() => setEvents([]))
    getLastMinuteEvents()
      .then(setLastMinute)
      .catch(() => {})
    getUserDashboard()
      .then((d) => {
        setGenres(d.musicGenres ?? [])
        setRecommendedId(d.events[0]?.id ?? null)
      })
      .catch(() => {})
  }, [])

  const userCoords = denied ? null : coords
  const discovered = useMemo(() => new Set(entries.map((e) => e.artistId)), [entries])

  const ticketRefs = useMemo<TicketRef[]>(
    () =>
      tickets.flatMap(({ ticket, event }) => {
        if (!event?.eventDate) return []
        const start = new Date(event.eventDate).getTime()
        return [{ eventId: ticket.eventId, start, night: nightIndex(start), coords: coordsOf(event) }]
      }),
    [tickets],
  )
  const ticketIds = useMemo(() => new Set(ticketRefs.map((t) => t.eventId)), [ticketRefs])

  /** Convierte un evento en un elemento del plan, con su motivo y distancias. Sirve también para la búsqueda. */
  const toItem = useCallback(
    (event: EventResponse): PlanItem => {
      const start = new Date(event.eventDate).getTime()
      const hasTicket = ticketIds.has(event.id)
      const flash = event.discountedAmount != null && event.discountedAmount < event.amount
      const discountPercent = flash
        ? (event.flashDealDiscountPercent ?? Math.round((1 - event.discountedAmount! / event.amount) * 100))
        : null
      const here = coordsOf(event)
      const userMeters = userCoords && here ? distanceMeters(userCoords, here) : null

      let reason: string | null = null
      let nearTicketMeters: number | null = null
      let score = 0

      if (!hasTicket) {
        // 1. Antes o después de tu concierto de esa noche, a poca distancia.
        const night = nightIndex(start)
        for (const t of ticketRefs) {
          if (t.night !== night || !t.coords || !here) continue
          const meters = distanceMeters(t.coords, here)
          if (meters > NEAR_TICKET_METERS) continue
          if (start < t.start && t.start - start <= 4 * HOUR) reason = "antes de tu concierto"
          else if (start >= t.start + 1.5 * HOUR) reason = "y después"
          if (reason) {
            nearTicketMeters = meters
            score += 3
            break
          }
        }
        // 2. Toca alguien que descubriste en Explora.
        const known = event.artists?.some((a) => discovered.has(a.id))
        if (known) {
          reason ??= "lo descubriste"
          score += 3
        }
        // 3. Uno de tus géneros.
        const genre = event.genres?.find((g) => genres.includes(g))
        if (genre) {
          reason ??= likesLabel(genre)
          score += 2
        }
        // 4. Lo que recomienda el dashboard.
        if (event.id === recommendedId) {
          reason ??= "recomendado"
          score += 1
        }
      }
      if (userMeters != null && userMeters <= 3000) score += 1

      return {
        event,
        start,
        offset: nightIndex(start) - nightIndex(now),
        hasTicket,
        flash,
        discountPercent,
        reason,
        nearTicketMeters,
        userMeters,
        score,
      }
    },
    [ticketIds, ticketRefs, userCoords, discovered, genres, recommendedId, now],
  )

  const items = useMemo<PlanItem[]>(() => {
    if (!events) return []
    const byId = new Map<string, EventResponse>()
    events.forEach((e) => byId.set(e.id, e))
    lastMinute.forEach((e) => byId.has(e.id) || byId.set(e.id, e))
    // Un evento con entrada comprada debe salir aunque no venga en el listado público.
    tickets.forEach(({ event }) => event && !byId.has(event.id) && byId.set(event.id, event))

    const out: PlanItem[] = []
    byId.forEach((event) => {
      if (!event.eventDate || event.status === "CANCELLED") return
      const start = new Date(event.eventDate).getTime()
      if (start < now - IN_PROGRESS_MS) return
      const item = toItem(event)
      if (item.offset >= 0 && item.offset < WEEK_NIGHTS) out.push(item)
    })
    return out.sort((a, b) => a.start - b.start)
  }, [events, lastMinute, tickets, now, toItem])

  const nights = useMemo<NightSummary[]>(
    () =>
      Array.from({ length: WEEK_NIGHTS }, (_, offset) => {
        const start = nightStart(now, offset)
        const its = items.filter((i) => i.offset === offset)
        const ticketsN = its.filter((i) => i.hasTicket)
        const offers = its.filter((i) => i.flash && !i.hasTicket && i.start > now)
        const forYou = its.filter((i) => i.reason && !i.flash)
        let highlight: string | null = null
        let kind: NightSummary["kind"] = null
        if (ticketsN[0]) {
          kind = "ticket"
          highlight = `Tu entrada: ${ticketsN[0].event.title}${forYou.length ? ` + ${forYou.length} para ti` : ""}`
        } else if (offers[0]) {
          kind = "offer"
          highlight = `Oferta: ${offers[0].event.title} −${offers[0].discountPercent}%`
        } else if (forYou[0]) {
          kind = "forYou"
          highlight = `Para ti: ${forYou[0].event.title}`
        }
        return {
          offset,
          start,
          short: nightShortLabel(start, offset),
          dayNum: start.getDate(),
          heading: nightHeading(start, offset),
          phrase: nightPhrase(start, offset),
          items: its,
          tickets: ticketsN,
          offers,
          forYou,
          highlight,
          kind,
        }
      }),
    [items, now],
  )

  const week = useMemo<WeekSummary>(() => {
    const ticketCount = nights.reduce((n, x) => n + x.tickets.length, 0)
    const offerCount = nights.reduce((n, x) => n + x.offers.length, 0)
    const forYouCount = nights.reduce((n, x) => n + x.forYou.length, 0)
    const best = nights
      .map((n) => ({ n, s: n.tickets.length * 3 + n.offers.length * 2 + n.forYou.length }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || a.n.offset - b.n.offset)[0]?.n
    const total = items.length
    const title = best
      ? `${best.phrase.charAt(0).toUpperCase()}${best.phrase.slice(1)} es tu noche`
      : total > 0
        ? "Semana por estrenar"
        : "Semana tranquila"
    const offersTonight = nights[0]?.offers.length ?? 0
    const detail = [
      ticketCount ? plural(ticketCount, "entrada", "entradas") : null,
      offersTonight
        ? `${plural(offersTonight, "oferta", "ofertas")} hoy`
        : offerCount
          ? plural(offerCount, "oferta", "ofertas")
          : null,
      forYouCount ? plural(forYouCount, "plan para ti", "planes para ti") : null,
      !ticketCount && !offerCount && !forYouCount ? plural(total, "evento", "eventos") : null,
    ]
      .filter(Boolean)
      .join(" · ")
    return { title, detail, ticketCount, offerCount, forYouCount }
  }, [nights, items])

  /** Ofertas de última hora aún por empezar, de la que más encaja contigo a la que menos. */
  const offers = useMemo(
    () =>
      lastMinute
        .filter((e) => e.status !== "CANCELLED" && !ticketIds.has(e.id))
        .map(toItem)
        .filter((i) => i.flash && i.start > now)
        .sort((a, b) => b.score - a.score || a.start - b.start),
    [lastMinute, toItem, ticketIds, now],
  )

  return { loading: events === null, now, items, nights, week, offers, genres, toItem }
}

/** Motivo de una oferta en formato corto: "Indie, como te gusta". */
export function offerReason(item: PlanItem): string | null {
  if (!item.reason) return null
  if (item.reason.startsWith("te gusta")) {
    const g = item.event.genres?.find((x) => likesLabel(x) === item.reason)
    return g ? `${genreLabel(g)}, como te gusta` : item.reason
  }
  if (item.nearTicketMeters != null) return item.reason === "y después" ? "Para después de tu concierto" : "Antes de tu concierto"
  if (item.reason === "lo descubriste") return "Lo descubriste en Explora"
  return null
}
