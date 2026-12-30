"use client"

import { BOOKING_STATUS_LABEL } from "@/lib/promoter/booking-status"
import { HelpTip } from "@/components/ui/help-tip"
import { useState } from "react"
import Link from "next/link"
import { getVenueGantt } from "@/lib/api/booking"
import type { BookingStatus } from "@/lib/api/types/booking"
import {
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EDITORIAL_INPUT,
  EditorialBackLink,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
} from "@/components/ui/editorial"
import { useLoad } from "@/hooks/use-load"
import { endOfDay, toDateInput, toInstant } from "@/lib/utils/date-input"

const STATUS_BAR: Record<BookingStatus, string> = {
  HOLD_1: "border border-black bg-[#FF3B00]",
  HOLD_2: "border border-black bg-white",
  CONFIRMED: "border border-black bg-black",
  EXPIRED: "border border-dashed border-black/50 bg-white",
  CANCELLED: "border border-black/30 bg-black/10",
}

function todayIso() {
  return toDateInput(new Date())
}

function addDaysIso(iso: string, days: number) {
  const d = new Date(toInstant(iso))
  d.setDate(d.getDate() + days)
  return toDateInput(d)
}

/** Días enteros entre dos fechas de calendario. */
function dayOffset(from: string, to: string) {
  return Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86_400_000)
}

export default function VenueGanttPage() {

  const [from, setFrom] = useState(todayIso())
  const [to, setTo] = useState(addDaysIso(todayIso(), 90))
  /** Lo que se está viendo: solo cambia al pulsar «Aplicar». */
  const [range, setRange] = useState({ from, to })
  const { data, loading, error, reload } = useLoad(`${range.from}/${range.to}`, () =>
    getVenueGantt({ from: toInstant(range.from, "00:00"), to: endOfDay(range.to) }),
  )
  const rows = data ?? []

  function apply() {
    if (range.from === from && range.to === to) reload()
    else setRange({ from, to })
  }

  const totalDays = dayOffset(range.from, range.to) + 1

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/bookings" label="RESERVAS DE FECHA" />
      <EditorialPageTitle eyebrow="Panel de promotora" title="Reservas por recinto" help={<HelpTip term="gantt" />} />
      <p className="-mt-4 mb-8 font-mono text-xs text-black/60 sm:-mt-6">
        Las reservas de cada recinto, fecha a fecha
      </p>

      <div className="mb-8 flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Desde</span>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className={`mt-1.5 ${EDITORIAL_INPUT}`}
          />
        </label>
        <label className="block">
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Hasta</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={`mt-1.5 ${EDITORIAL_INPUT}`}
          />
        </label>
        <button onClick={apply} className={EDITORIAL_BTN_INVERSE}>
          Aplicar
        </button>
      </div>

      {loading && <SkeletonBlock className="h-48" />}

      {error && <EmptyBlock title={error.message} />}

      {!loading && !error && rows.length === 0 && <EmptyBlock title="Sin reservas en este rango" />}

      {!loading && !error && rows.length > 0 && (
        <div className={`p-6 ${EDITORIAL_CARD}`}>
          <div className="space-y-5">
            {rows.map(({ venueId, venueName, bars }) => (
              <div key={venueId ?? venueName}>
                <p className="mb-1.5 font-mono text-xs font-bold uppercase tracking-widest text-black">{venueName}</p>
                <div className="relative h-8 border border-black/30 bg-[#F4F1EA]">
                  {bars.map((b) => {
                    const start = Math.max(0, dayOffset(range.from, toDateInput(b.start)))
                    const leftPct = (start / totalDays) * 100
                    const widthPct = Math.max(1.5, (1 / totalDays) * 100)
                    return (
                      <Link
                        key={b.bookingId}
                        href={`/promoter/bookings/${b.bookingId}`}
                        title={`${b.artistName ?? "Artista"} · ${toDateInput(b.start)}`}
                        aria-label={`${b.artistName ?? "Artista"}, ${toDateInput(b.start)}, ${BOOKING_STATUS_LABEL[b.status]}`}
                        className={`absolute top-1 h-6 ${STATUS_BAR[b.status]} transition-opacity hover:opacity-80`}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      />
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap gap-4 border-t border-black pt-4">
            {(["HOLD_1", "HOLD_2", "CONFIRMED", "EXPIRED", "CANCELLED"] as const).map((s) => (
              <div key={s} className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                <span className={`h-3 w-3 ${STATUS_BAR[s]}`} />
                {BOOKING_STATUS_LABEL[s]}
              </div>
            ))}
          </div>
        </div>
      )}
    </PromoterPage>
  )
}
