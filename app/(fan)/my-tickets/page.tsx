"use client"

import Link from "next/link"
import { ChevronRight, QrCode } from "lucide-react"
import { EditorialShell, SkeletonBlock } from "@/components/ui/editorial"
import { NightView } from "@/components/fan/night/night-view"
import { AfterEventCard } from "@/components/fan/night/after-event-card"
import { TicketQrCards } from "@/components/fan/tickets/ticket-qr-card"
import { dayOfTickets, splitTickets, useEnrichedTickets, useNow, whenLabel } from "@/hooks/use-enriched-tickets"

export default function MyTicketsPage() {
  const { tickets, loading, error } = useEnrichedTickets()
  const now = useNow()

  const dayOf = dayOfTickets(tickets, now)
  const nextUp = splitTickets(tickets, now).upcoming[0] ?? null
  const nextWhen = nextUp ? whenLabel(nextUp.event?.eventDate, now) : null
  const today = new Date(now).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "")

  // Acceso a todas las entradas: una sola fila, siempre a mano.
  const ticketsRow = loading ? (
    <SkeletonBlock className="mt-6 h-16" />
  ) : !error ? (
    <Link
      href="/my-tickets/entradas"
      className="group mt-6 flex min-h-15 items-center gap-3.5 border border-black bg-white px-3.5 py-2.5 text-black transition-colors hover:bg-black hover:text-white"
    >
      <QrCode className="h-6 w-6 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block font-mono text-[13px] font-bold uppercase tracking-widest">
          Mis entradas{tickets.length > 0 && ` · ${tickets.length}`}
        </span>
        <span className="mt-0.5 block truncate font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 group-hover:text-white/70">
          {dayOf.length > 0
            ? "Ver todas"
            : nextUp && nextWhen
              ? `${nextWhen.label} · ${nextUp.event?.title ?? "Evento"}`
              : tickets.length > 0
                ? "Sin eventos próximos"
                : "Aún no tienes entradas"}
        </span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0" aria-hidden />
    </Link>
  ) : null

  return (
    <EditorialShell>
      <div className="mx-auto max-w-xl">
        <header className="mb-4 flex items-baseline justify-between gap-3">
          <h1 className="font-sans text-[28px]! font-black uppercase leading-none tracking-tight text-black">Mi noche</h1>
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">{today}</span>
        </header>

        {/* Después del evento: invita a reseñar y enseña el sello ganado */}
        {!loading && !error && <AfterEventCard tickets={tickets} now={now} />}

        {/* El día del evento el QR ya está a la vista: cero toques para entrar */}
        {!loading && !error && dayOf.length > 0 && (
          <div className="mb-5">
            <TicketQrCards items={dayOf} now={now} />
          </div>
        )}

        <NightView tickets={tickets} ticketsRow={ticketsRow} dayOf={dayOf.length > 0} />

        <p className="mt-12 text-center font-mono text-xs font-bold uppercase tracking-[0.3em] text-black/55">
          [ FIN DE MI NOCHE ]
        </p>
      </div>
    </EditorialShell>
  )
}
