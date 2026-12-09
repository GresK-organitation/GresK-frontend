"use client"

import Link from "next/link"
import { ArrowRight, QrCode } from "lucide-react"
import type { ShowResponse } from "@/lib/api/shows"
import type { PromoterEvent } from "@/lib/api/promoter"
import type { PendingRiderResponse } from "@/lib/api/riders"
import { EDITORIAL_CARD } from "@/components/ui/editorial"
import type { HealthItem } from "@/lib/dashboard/show-health"
import { ShowHealthRow } from "@/components/promoter/dashboard/show-health-row"

function countdown(iso: string): { label: string; today: boolean } {
  const target = new Date(iso)
  const now = new Date()
  const sameDay = target.toDateString() === now.toDateString()
  if (sameDay) {
    return {
      label: `HOY · ${target.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}`,
      today: true,
    }
  }
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((startOf(target) - startOf(now)) / 86_400_000)
  return { label: days === 1 ? "MAÑANA" : `EN ${days} DÍAS`, today: false }
}

/** Shows activos (futuros o de hoy, ni cancelados ni cerrados) ordenados del más cercano al más lejano. */
export function pickActiveShows(shows: ShowResponse[]): ShowResponse[] {
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const open = new Set(["OPCION_HOLD", "CONFIRMADO", "EN_VENTA", "EN_EJECUCION"])
  return shows
    .filter((s) => open.has(s.status) && s.scheduledDate && new Date(s.scheduledDate) >= startOfToday)
    .sort((a, b) => +new Date(a.scheduledDate!) - +new Date(b.scheduledDate!))
}

/** Pick del próximo show: el más cercano en el futuro (o hoy) que no esté cancelado ni cerrado. */
export function pickNextShow(shows: ShowResponse[]): ShowResponse | null {
  return pickActiveShows(shows)[0] ?? null
}

const STATUS_LABEL: Record<string, string> = {
  OPCION_HOLD: "Opción",
  CONFIRMADO: "Confirmado",
  EN_VENTA: "En venta",
  EN_EJECUCION: "En ejecución",
}

/** Ficha compacta de un show activo que no es el próximo. */
export function ActiveShowCard({ show, event, health }: { show: ShowResponse; event: PromoterEvent | null; health?: HealthItem[] }) {
  const { label, today } = countdown(show.scheduledDate!)
  const sold = event?.ticketsSold ?? 0
  const capacity = event?.totalCapacity ?? show.venueBooking?.confirmedCapacity ?? 0
  const pct = capacity > 0 ? Math.min(100, Math.round((sold / capacity) * 100)) : 0
  const isHold = show.status === "OPCION_HOLD"

  return (
    <Link
      href={`/promoter/shows/${show.id}`}
      className={`group flex h-full flex-col justify-between gap-3 p-5 transition-colors hover:bg-black hover:text-white ${EDITORIAL_CARD}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`font-mono text-[11px] font-bold uppercase tracking-widest ${today ? "text-[#FF3B00]" : "text-black/65 group-hover:text-white/60"}`}>
          {label}
        </p>
        <span
          className={`shrink-0 border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest ${
            isHold ? "border-[#FF3B00] text-[#FF3B00]" : "border-current"
          }`}
        >
          {STATUS_LABEL[show.status] ?? show.status}
        </span>
      </div>
      <div className="min-w-0">
        <h3 className="truncate font-sans text-lg font-black uppercase leading-tight tracking-tight">{show.name}</h3>
        <p className="mt-1 truncate font-mono text-[11px] font-bold uppercase tracking-widest text-black/65 group-hover:text-white/60">
          {new Date(show.scheduledDate!).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}
          {show.venueBooking ? ` · ${show.venueBooking.venueName}` : " · Sin recinto"}
        </p>
      </div>
      {event && capacity > 0 ? (
        <div>
          <div className="mb-1 flex items-baseline justify-between font-mono text-[11px] font-bold uppercase tracking-widest">
            <span>{sold} / {capacity}</span>
            <span className="text-[#FF3B00]">{pct}%</span>
          </div>
          <div className="h-1.5 border border-current">
            <div className="h-full bg-current" style={{ width: `${pct}%` }} />
          </div>
        </div>
      ) : (
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 group-hover:text-white/50">
          {show.linkedMarketplaceEventId ? "Sin ventas aún" : "Sin ficha de venta"}
        </p>
      )}
      {health && health.length > 0 && (
        <div className="group-hover:[&_li]:!text-white/80">
          <ShowHealthRow items={health.filter((h) => h.state !== "ok").slice(0, 3)} />
        </div>
      )}
    </Link>
  )
}

export function NextShowCard({
  show,
  event,
  pendingRider,
  health,
  className = "mb-10",
}: {
  show: ShowResponse
  event: PromoterEvent | null
  pendingRider: PendingRiderResponse | null
  /** Semáforo del show; si no se pasa, se muestran solo las comprobaciones básicas. */
  health?: HealthItem[]
  /** Margen/tamaño externo; por defecto deja separación inferior. */
  className?: string
}) {
  const { label, today } = countdown(show.scheduledDate!)
  const sold = event?.ticketsSold ?? 0
  const capacity = event?.totalCapacity ?? show.venueBooking?.confirmedCapacity ?? 0
  const pct = capacity > 0 ? Math.min(100, Math.round((sold / capacity) * 100)) : 0

  const checks: { ok: boolean; text: string }[] = [
    { ok: !!show.venueBooking, text: show.venueBooking ? show.venueBooking.venueName : "Sin recinto" },
    { ok: !!show.linkedMarketplaceEventId, text: show.linkedMarketplaceEventId ? "Ficha de venta" : "Sin ficha de venta" },
  ]
  if (pendingRider) {
    checks.push({ ok: false, text: `Rider: ${pendingRider.unconfirmedRequiredCount} pendientes` })
  }

  return (
    <section className={`${className} bg-black p-6 text-white md:p-8 ${EDITORIAL_CARD.replace("bg-white", "")}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className={`font-mono text-[11px] font-bold uppercase tracking-[0.2em] ${today ? "text-[#FF3B00]" : "text-white/60"}`}>
            {"// Próximo show · "}{label}
          </p>
          <h2 className="mt-2 font-sans text-3xl font-black uppercase leading-none tracking-tight md:text-5xl">
            {show.name}
          </h2>
          <p className="mt-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white/60">
            {new Date(show.scheduledDate!).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}
            {show.venueBooking ? ` · ${show.venueBooking.venueName}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {today && (
            <Link
              href="/promoter/scan"
              className="inline-flex items-center gap-2 border-2 border-[#FF3B00] bg-[#FF3B00] px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-white"
            >
              <QrCode className="h-4 w-4" /> Escáner
            </Link>
          )}
          <Link
            href={`/promoter/shows/${show.id}`}
            className="inline-flex items-center gap-2 border-2 border-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-white hover:text-black"
          >
            Abrir ficha <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {event && capacity > 0 && (
        <div className="mt-6">
          <div className="mb-1 flex items-baseline justify-between font-mono text-[11px] font-bold uppercase tracking-widest">
            <span>{sold} / {capacity} entradas</span>
            <span className="text-[#FF3B00]">{pct}%</span>
          </div>
          <div className="h-2 border border-white">
            <div className="h-full bg-white transition-all duration-700" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      {health ? (
        <div className="mt-5">
          <ShowHealthRow items={health} dark />
        </div>
      ) : (
        <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] font-bold uppercase tracking-widest">
          {checks.map((c) => (
            <li key={c.text} className={c.ok ? "text-white/70" : "text-[#FF3B00]"}>
              {c.ok ? "[ ✓ ]" : "[ ! ]"} {c.text}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
