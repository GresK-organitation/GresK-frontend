"use client"

import { useEffect, useState, Suspense, type ReactNode } from "react"
import { useParams, useSearchParams } from "next/navigation"
import { Calendar, Zap, Eye, Tag, Flame } from "lucide-react"
import { getEvent, formatGenres } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { Navbar } from "@/components/navigation/navbar"
import { EditorialShell, EditorialBackLink, EmptyBlock } from "@/components/ui/editorial"
import { OfferCountdown, useCountdown } from "@/components/fan/last-minute/offer-countdown"
import { OfferCover } from "@/components/fan/last-minute/offer-cover"
import { OfferDetails } from "@/components/fan/last-minute/offer-details"
import { offerPrice } from "@/components/fan/last-minute/offer-price"
import { OfferPurchase } from "@/components/fan/last-minute/offer-purchase"

// ── Page wrapper (Suspense required for useSearchParams en App Router) ─────

export default function LastMinuteDetailPageWrapper() {
  return (
    <Suspense
      fallback={
        <EditorialShell>
          <EmptyBlock title="[ CARGANDO… ]" />
        </EditorialShell>
      }
    >
      <LastMinuteDetailPage />
    </Suspense>
  )
}

function LastMinuteDetailPage() {
  const { id } = useParams<{ id: string }>()
  const searchParams = useSearchParams()

  // Atribución de recomendaciones de creadores (Tastemakers): si se llegó vía
  // un enlace de recomendación (?rec=<id>), se propaga hasta la compra.
  const recommendationId = searchParams.get("rec") ?? undefined

  const [event, setEvent] = useState<EventResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    getEvent(id)
      .then(setEvent)
      .catch(() => setEvent(null))
      .finally(() => setLoading(false))
  }, [id])

  const timeLeft = useCountdown(event?.eventDate)

  if (loading) {
    return (
      <EditorialShell>
        <EmptyBlock title="[ CARGANDO… ]" />
      </EditorialShell>
    )
  }

  if (!event) {
    return (
      <EditorialShell>
        <EditorialBackLink href="/feed" label="VOLVER AL INICIO" />
        <EmptyBlock title="[ OFERTA NO ENCONTRADA ]" />
      </EditorialShell>
    )
  }

  const price = offerPrice(event)

  // Fecha legible
  const eventDateObj = event.eventDate ? new Date(event.eventDate) : null
  const dateStr = eventDateObj
    ? eventDateObj.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })
    : "—"
  const timeStr = eventDateObj
    ? eventDateObj.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })
    : "—"

  return (
    <div className="min-h-screen bg-[#F4F1EA]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 pt-24 pb-32 md:px-8">
        {/* Back */}
        <EditorialBackLink href="/feed" label="VOLVER AL INICIO" />

        {/* Flash deal banner */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-black bg-black p-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-[#FF3B00]">
              <Flame className="h-5 w-5 text-black" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">
                [ ÚLTIMA HORA · GRESK ]
              </p>
              <p className="font-sans text-sm font-black uppercase">Oferta relámpago exclusiva</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 border border-white px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
              <Zap className="h-3 w-3" />
              ENTREGA AL INSTANTE
            </span>
          </div>
        </div>

        {/* Hero */}
        <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <OfferCover event={event} price={price} />

          {/* Info */}
          <div className="flex flex-col">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-black/60">
              {"//"} ÚLTIMA HORA
            </p>
            <h1 className="mt-1 font-sans text-4xl font-black uppercase leading-[0.9] tracking-tight text-black md:text-5xl lg:text-6xl">
              {event.title}
            </h1>
            {event.place && (
              <p className="mt-4 font-mono text-sm font-bold uppercase tracking-widest text-black/60">{event.place}</p>
            )}
            <div className="mt-2 flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-widest text-black">
              <Calendar className="h-4 w-4" />
              <span>{dateStr} · {timeStr}</span>
            </div>

            {/* Chips */}
            <div className="mt-5 flex flex-wrap gap-2">
              {event.genres.length > 0 && (
                <Chip icon={<Tag className="h-3 w-3" />}>{formatGenres(event.genres)}</Chip>
              )}
              {event.artists[0] && (
                <Chip icon={<Eye className="h-3 w-3" />}>{event.artists[0].name}</Chip>
              )}
            </div>

            <OfferCountdown event={event} timeLeft={timeLeft} />

            <OfferPurchase event={event} price={price} expired={timeLeft.expired} recommendationId={recommendationId} />
          </div>
        </section>

        <OfferDetails event={event} discountPct={price.discountPct} dateStr={dateStr} timeStr={timeStr} />
      </main>
    </div>
  )
}

function Chip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 border border-black bg-white px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
      {icon}
      {children}
    </span>
  )
}
