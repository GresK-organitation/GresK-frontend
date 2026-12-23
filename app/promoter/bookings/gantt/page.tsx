"use client"

import { HelpTip } from "@/components/ui/help-tip"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getVenueGantt, type BookingStatus, type VenueGanttRow } from "@/lib/api/bookings"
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
  const router = useRouter()

  const [from, setFrom] = useState(todayIso())
  const [to, setTo] = useState(addDaysIso(todayIso(), 90))
  const [rows, setRows] = useState<VenueGanttRow[]>([])
  const [range, setRange] = useState({ from, to })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function load() {
    try {
      setLoading(true)
      setError(null)
      setRows(await getVenueGantt({ from: toInstant(from, "00:00"), to: endOfDay(to) }))
      setRange({ from, to })
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar el Gantt")
    } finally {
      setLoading(false)
    }
  }

  const totalDays = dayOffset(range.from, range.to) + 1

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/bookings" label="BOOKINGS" />
      <EditorialPageTitle eyebrow="Panel de promotora" title="Gantt por recinto" help={<HelpTip term="gantt" />} />
      <p className="-mt-4 mb-8 font-mono text-xs text-black/60 sm:-mt-6">
        Vista simplificada de reservas por venue y fecha
      </p>

      <div className="mb-8 flex flex-wrap items-end gap-3">
        <div>
          <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Desde</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className={`mt-1.5 ${EDITORIAL_INPUT}`}
          />
        </div>
        <div>
          <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Hasta</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={`mt-1.5 ${EDITORIAL_INPUT}`}
          />
        </div>
        <button onClick={load} className={EDITORIAL_BTN_INVERSE}>
          Aplicar
        </button>
      </div>

      {loading && <SkeletonBlock className="h-48" />}

      {error && <EmptyBlock title={error} />}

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
                      <div
                        key={b.bookingId}
                        title={`${b.artistName ?? "Artista"} · ${toDateInput(b.start)}`}
                        className={`absolute top-1 h-6 ${STATUS_BAR[b.status]} cursor-pointer transition-opacity hover:opacity-80`}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        onClick={() => router.push(`/promoter/bookings/${b.bookingId}`)}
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
                {s === "HOLD_1" ? "Hold 1" : s === "HOLD_2" ? "Hold 2" : s === "CONFIRMED" ? "Confirmado" : s === "EXPIRED" ? "Caducada" : "Cancelado"}
              </div>
            ))}
          </div>
        </div>
      )}
    </PromoterPage>
  )
}
