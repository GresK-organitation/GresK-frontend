"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { MapPin, Star } from "lucide-react"
import { getMyPassport, type PassportStamp } from "@/lib/api/passport"
import { getUserAttendedEvents, type AttendedEventResponse } from "@/lib/api/reviews"
import { fmtDate, splitTickets, type EnrichedTicket } from "@/hooks/use-enriched-tickets"

/** Cuánto tiempo después del evento Mi Noche sigue invitando a reseñar. */
const AFTER_WINDOW_MS = 7 * 24 * 60 * 60 * 1000
const BASE_POINTS = 50

function sinceLabel(iso: string | null | undefined, now: number): string {
  if (!iso) return "Reciente"
  const hours = (now - new Date(iso).getTime()) / 3_600_000
  if (hours <= 24) return "Anoche"
  const days = Math.round(hours / 24)
  return days === 1 ? "Ayer" : `Hace ${days} días`
}

function StampBadge({ stamp }: { stamp: PassportStamp }) {
  return (
    <div
      aria-label="Sello del pasaporte conseguido"
      className="relative flex h-28 w-28 shrink-0 -rotate-6 flex-col items-center justify-center border-4 border-double border-[#FF3B00] px-2 text-center text-[#FF3B00]"
    >
      <span className="font-mono text-[9px] font-black uppercase tracking-[0.2em]">Sello</span>
      <span className="my-0.5 line-clamp-2 font-sans text-[11px] font-black uppercase leading-tight">
        {stamp.eventTitle}
      </span>
      <span className="flex items-center gap-0.5 font-mono text-[9px] font-bold uppercase tracking-wide">
        <MapPin className="h-2.5 w-2.5" />
        {stamp.venueCity}
      </span>
      <span className="font-mono text-[9px] font-bold">{fmtDate(stamp.eventDate)}</span>
    </div>
  )
}

/**
 * Estado "después" de Mi Noche: tras el evento invita a valorarlo (+puntos) y enseña el sello
 * del pasaporte que se ganó al entrar. Muestra el evento reciente más cercano sin reseñar.
 */
export function AfterEventCard({ tickets, now }: { tickets: EnrichedTicket[]; now: number }) {
  const [attended, setAttended] = useState<AttendedEventResponse[] | null>(null)
  const [stamps, setStamps] = useState<PassportStamp[]>([])

  const recent = splitTickets(tickets, now).past.filter(
    ({ event }) => event?.eventDate && now - new Date(event.eventDate).getTime() <= AFTER_WINDOW_MS,
  )

  useEffect(() => {
    if (recent.length === 0) return
    getUserAttendedEvents().then(setAttended).catch(() => setAttended([]))
    getMyPassport().then((p) => setStamps(p.stamps)).catch(() => {})
    // Solo depende de si hay eventos recientes: no hace falta recargar cada minuto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recent.length > 0])

  if (!attended || recent.length === 0) return null

  // El más reciente que el backend marque como pendiente de reseña.
  const target = recent
    .map((t) => ({ t, row: attended.find((a) => a.ticketId === t.ticket.id) }))
    .find(({ row }) => row?.pending)
  if (!target) return null

  const { t } = target
  const stamp = stamps.find((s) => s.eventId === t.ticket.eventId)

  return (
    <section className="mb-4 border border-black bg-white">
      <div className="flex items-center justify-between bg-black px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white">
        <span>[ {sinceLabel(t.event?.eventDate, now)} · {fmtDate(t.event?.eventDate)} ]</span>
        <span className="text-[#FF3B00]">+{BASE_POINTS} pts</span>
      </div>

      <div className="flex items-center gap-4 p-4">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/50">¿Qué tal estuvo?</p>
          <h2 className="mt-1 font-sans text-xl! font-black uppercase leading-tight tracking-tight text-black">
            {t.event?.title ?? "Tu evento"}
          </h2>
          <div className="mt-2 flex gap-1 text-black/25" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} className="h-5 w-5" />
            ))}
          </div>
        </div>
        {stamp && <StampBadge stamp={stamp} />}
      </div>

      <div className="grid grid-cols-1 gap-2 border-t border-black p-3">
        <Link
          href={`/my-events/${t.ticket.id}/review`}
          className="flex min-h-12 items-center justify-center border-2 border-black bg-[#FF3B00] px-4 font-mono text-sm font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
        >
          [ VALORAR AHORA ]
        </Link>
        {stamp && (
          <Link
            href="/perfil?tab=pasaporte"
            className="flex min-h-11 items-center justify-center font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-[#FF3B00]"
          >
            Ver sello en mi pasaporte -&gt;
          </Link>
        )}
      </div>
    </section>
  )
}
