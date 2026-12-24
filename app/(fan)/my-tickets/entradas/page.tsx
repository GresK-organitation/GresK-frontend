"use client"

import { useState } from "react"
import Link from "next/link"
import { QrCode } from "lucide-react"
import {
  EditorialShell,
  EditorialPageTitle,
  EditorialBackLink,
  SectionHeading,
  EmptyBlock,
  SkeletonBlock,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CHIP,
  editorialTabClass,
} from "@/components/ui/editorial"
import { TicketCard } from "@/components/fan/tickets/ticket-card"
import { fmtDate, fmtTime, splitTickets, useEnrichedTickets, whenLabel } from "@/hooks/use-enriched-tickets"

export default function MisEntradasPage() {
  const { tickets, others, loading, error } = useEnrichedTickets()
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming")

  const now = Date.now()
  const { upcoming, past } = splitTickets(tickets, now)
  const nextUp = upcoming[0] ?? null
  const restUpcoming = upcoming.slice(1)
  // Las pestañas solo existen si hay de ambos tipos; si no, se muestra la única lista que haya.
  const showTabs = restUpcoming.length > 0 && past.length > 0
  const activeTab = showTabs ? tab : restUpcoming.length > 0 ? "upcoming" : "past"
  const visibleList = activeTab === "upcoming" ? restUpcoming : past

  let n = 0
  const idx = () => String(++n).padStart(2, "0")

  return (
    <EditorialShell>
      <EditorialBackLink href="/my-tickets" label="MI NOCHE" />
      <EditorialPageTitle
        eyebrow="Entradas"
        title="Mis entradas"
        action={
          !loading && tickets.length > 0 ? (
            <span className={EDITORIAL_CHIP}>
              {tickets.length} {tickets.length === 1 ? "entrada" : "entradas"}
            </span>
          ) : undefined
        }
      />

      {loading && <SkeletonBlock className="h-56" />}

      {!loading && error && <EmptyBlock title="No se pudieron cargar tus entradas" />}

      {!loading && !error && tickets.length + others.length === 0 && (
        <div>
          <EmptyBlock title="Aún no tienes entradas" description="Compra la primera y aparecerá aquí, lista para entrar." />
          <Link href="/descubre" className={`${EDITORIAL_BTN_INVERSE} mt-3 min-h-11 w-full`}>
            [ DESCUBRIR EVENTOS ]
          </Link>
        </div>
      )}

      {!loading && !error && nextUp && (() => {
        const { label, today } = whenLabel(nextUp.event?.eventDate, now)
        return (
          <section className="mb-12">
            <SectionHeading index={idx()} title="Tu próxima entrada" compact />
            <div className={`border border-black p-5 ${today ? "bg-[#FF3B00] text-black" : "bg-black text-white"}`}>
              <p className={`font-mono text-[10px] font-bold uppercase tracking-widest ${today ? "text-black" : "text-[#FF3B00]"}`}>
                [ {label} ]
              </p>
              <h2 className="mt-2 font-sans text-2xl! font-black uppercase leading-tight tracking-tight">
                {nextUp.event?.title ?? "Evento"}
              </h2>
              <p className={`mt-2 font-mono text-xs font-bold uppercase tracking-widest ${today ? "text-black/70" : "text-white/60"}`}>
                {fmtDate(nextUp.event?.eventDate)} · {fmtTime(nextUp.event?.eventDate)} ·{" "}
                {nextUp.event?.place ?? nextUp.event?.city ?? "—"}
              </p>
              <Link
                href={`/my-tickets/${nextUp.ticket.id}?eventId=${nextUp.ticket.eventId}`}
                className={`mt-5 flex min-h-14 w-full items-center justify-center gap-3 border-2 px-4 font-mono text-sm font-bold uppercase tracking-widest transition-colors ${
                  today
                    ? "border-black bg-black text-white hover:bg-white hover:text-black"
                    : "border-white bg-white text-black hover:border-[#FF3B00] hover:bg-[#FF3B00]"
                }`}
              >
                <QrCode className="h-5 w-5" />
                [ ABRIR MI ENTRADA ]
              </Link>
            </div>
          </section>
        )
      })()}

      {!loading && !error && visibleList.length > 0 && (
        <section>
          <SectionHeading
            index={idx()}
            title={nextUp ? "Más entradas" : "Entradas pasadas"}
            compact
          />

          {showTabs && (
            <div className="mb-4 grid grid-cols-2 gap-2" role="tablist" aria-label="Filtrar entradas">
              {(["upcoming", "past"] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === key}
                  onClick={() => setTab(key)}
                  className={`${editorialTabClass(activeTab === key)} min-h-11`}
                >
                  {key === "upcoming" ? `Próximas · ${restUpcoming.length}` : `Pasadas · ${past.length}`}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-3">
            {visibleList.map(({ ticket, event }) => (
              <TicketCard key={ticket.id} ticket={ticket} event={event} past={activeTab === "past"} />
            ))}
          </div>
        </section>
      )}

      {!loading && !error && others.length > 0 && (
        <section className={visibleList.length > 0 ? "mt-12" : undefined}>
          <SectionHeading index={idx()} title="No valen para entrar" compact />
          <div className="space-y-3">
            {others.map(({ ticket, event }) => (
              <TicketCard key={ticket.id} ticket={ticket} event={event} />
            ))}
          </div>
        </section>
      )}
    </EditorialShell>
  )
}
