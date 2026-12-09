"use client"

import { HelpTip } from "@/components/ui/help-tip"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { getVenueGantt, type BookingResponse, type BookingStatus } from "@/lib/api/bookings"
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

const STATUS_BAR: Record<BookingStatus, string> = {
  HOLD_1: "border border-black bg-[#FF3B00]",
  HOLD_2: "border border-black bg-white",
  CONFIRMED: "border border-black bg-black",
  CANCELLED: "border border-black/30 bg-black/10",
}

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

function addDaysIso(iso: string, days: number) {
  const d = new Date(iso)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

function dayOffset(from: string, iso: string) {
  return (new Date(iso).getTime() - new Date(from).getTime()) / 86_400_000
}

export default function VenueGanttPage() {
  const router = useRouter()

  const [from, setFrom] = useState(todayIso())
  const [to, setTo] = useState(addDaysIso(todayIso(), 90))
  const [bookings, setBookings] = useState<BookingResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function load() {
    try {
      setLoading(true)
      setError(null)
      const data = await getVenueGantt({ from, to })
      setBookings(data)
    } catch {
      setError("No se pudo cargar el Gantt")
    } finally {
      setLoading(false)
    }
  }

  const totalDays = Math.max(1, dayOffset(from, to))

  const byVenue = useMemo(() => {
    const map = new Map<string, BookingResponse[]>()
    for (const b of bookings) {
      const key = b.venueName || "Sin recinto"
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(b)
    }
    return Array.from(map.entries())
  }, [bookings])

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

      {!loading && !error && byVenue.length === 0 && <EmptyBlock title="Sin reservas en este rango" />}

      {!loading && !error && byVenue.length > 0 && (
        <div className={`p-6 ${EDITORIAL_CARD}`}>
          <div className="space-y-5">
            {byVenue.map(([venueName, items]) => (
              <div key={venueName}>
                <p className="mb-1.5 font-mono text-xs font-bold uppercase tracking-widest text-black">{venueName}</p>
                <div className="relative h-8 border border-black/30 bg-[#F4F1EA]">
                  {items.map((b) => {
                    const start = Math.max(0, dayOffset(from, b.eventDate))
                    const leftPct = (start / totalDays) * 100
                    const widthPct = Math.max(1.5, (1 / totalDays) * 100)
                    return (
                      <div
                        key={b.id}
                        title={`${b.artistName ?? "Artista"} · ${b.eventDate.slice(0, 10)}`}
                        className={`absolute top-1 h-6 ${STATUS_BAR[b.status]} cursor-pointer transition-opacity hover:opacity-80`}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        onClick={() => router.push(`/promoter/bookings/${b.id}`)}
                      />
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap gap-4 border-t border-black pt-4">
            {(["HOLD_1", "HOLD_2", "CONFIRMED", "CANCELLED"] as const).map((s) => (
              <div key={s} className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                <span className={`h-3 w-3 ${STATUS_BAR[s]}`} />
                {s === "HOLD_1" ? "Hold 1" : s === "HOLD_2" ? "Hold 2" : s === "CONFIRMED" ? "Confirmado" : "Cancelado"}
              </div>
            ))}
          </div>
        </div>
      )}
    </PromoterPage>
  )
}
