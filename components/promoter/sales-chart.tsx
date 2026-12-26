"use client"

import { useMemo } from "react"
import type { EventSalesTimeline } from "@/lib/api/types/event"
import { EDITORIAL_CARD } from "@/components/ui/editorial"

const LABEL = "font-mono text-[11px] font-bold uppercase tracking-widest text-black/65"
const DAY_MS = 86_400_000
const W = 640
const H = 260
const PAD = { l: 44, r: 16, t: 14, b: 54 }
const BARS_H = 28

const dayIndex = (iso: string) => Math.floor(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY_MS)
const todayIndex = () => dayIndex(new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" }))
const fmtDay = (idx: number) =>
  new Date(idx * DAY_MS).toLocaleDateString("es-ES", { day: "numeric", month: "short", timeZone: "UTC" })

export function SalesChart({
  timeline,
  breakEven,
  fallbackEventDate,
}: {
  timeline: EventSalesTimeline
  breakEven: number | null
  fallbackEventDate: string | null
}) {
  const m = useMemo(() => {
    const { days, capacity } = timeline
    if (days.length === 0 || capacity <= 0) return null

    const start = dayIndex(days[0].date)
    const today = Math.max(todayIndex(), dayIndex(days[days.length - 1].date))
    const eventIso = (timeline.eventDate ?? fallbackEventDate)?.slice(0, 10)
    const eventIdx = eventIso ? dayIndex(eventIso) : null
    const end = Math.max(today, eventIdx ?? today, start + 1)

    const sold = timeline.totalSold
    // Ritmo: media diaria de los últimos 7 días (o los que haya).
    const recent = days.slice(-7)
    const rate = recent.reduce((s, d) => s + d.sold, 0) / recent.length

    const target = eventIdx != null && eventIdx > start ? { from: start, to: eventIdx } : null
    const targetNow = target ? Math.min(capacity, (capacity * (today - start)) / (target.to - target.from)) : null

    const projDays = eventIdx != null ? Math.max(0, eventIdx - today) : 0
    const projectedAtEvent = eventIdx != null ? Math.min(capacity, Math.round(sold + rate * projDays)) : null

    const maxDaily = Math.max(1, ...days.map((d) => d.sold))
    return { days, capacity, start, today, end, eventIdx, sold, rate, target, targetNow, projectedAtEvent, projDays, maxDaily }
  }, [timeline, fallbackEventDate])

  if (!m) {
    return (
      <div className={`${EDITORIAL_CARD} p-5`}>
        <p className={LABEL}>{"// Ventas por día"}</p>
        <p className="mt-4 font-mono text-xs font-bold uppercase tracking-widest text-black/65">
          Aún no hay ventas: la gráfica aparecerá con la primera entrada vendida.
        </p>
      </div>
    )
  }

  const plotW = W - PAD.l - PAD.r
  const plotH = H - PAD.t - PAD.b
  const x = (d: number) => PAD.l + ((d - m.start) / (m.end - m.start)) * plotW
  const y = (v: number) => PAD.t + plotH - (Math.min(v, m.capacity) / m.capacity) * plotH

  const real = m.days.map((d) => `${x(dayIndex(d.date)).toFixed(1)},${y(d.cumulative).toFixed(1)}`).join(" ")
  const proj =
    m.eventIdx != null && m.eventIdx > m.today && m.projectedAtEvent != null
      ? `${x(m.today).toFixed(1)},${y(m.sold).toFixed(1)} ${x(m.eventIdx).toFixed(1)},${y(m.projectedAtEvent).toFixed(1)}`
      : null

  const behind = m.targetNow != null && m.sold < m.targetNow * 0.9
  const projPct = m.projectedAtEvent != null ? Math.round((m.projectedAtEvent / m.capacity) * 100) : null
  const reachesBreakEven = breakEven != null && m.projectedAtEvent != null ? m.projectedAtEvent >= breakEven : null

  return (
    <div className={`${EDITORIAL_CARD} p-5`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className={LABEL}>{"// Ventas acumuladas"}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] font-bold uppercase tracking-widest">
          <span className="flex items-center gap-1.5"><i className="inline-block h-0.5 w-5 bg-black" />Real</span>
          <span className="flex items-center gap-1.5"><i className="inline-block h-0 w-5 border-t-2 border-dashed border-black" />Proyección</span>
          <span className="flex items-center gap-1.5"><i className="inline-block h-px w-5 bg-black/40" />Objetivo</span>
          {breakEven != null && <span className="flex items-center gap-1.5 text-[#c42e00]"><i className="inline-block h-0.5 w-5 bg-[#FF3B00]" />Equilibrio</span>}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full" role="img" aria-label="Ventas acumuladas, objetivo y proyección">
        {/* ejes */}
        <line x1={PAD.l} y1={PAD.t} x2={PAD.l} y2={PAD.t + plotH} stroke="black" />
        <line x1={PAD.l} y1={PAD.t + plotH} x2={W - PAD.r} y2={PAD.t + plotH} stroke="black" />
        <text x={PAD.l - 6} y={PAD.t + 4} textAnchor="end" className="fill-black/60 font-mono text-[11px]">{m.capacity}</text>
        <text x={PAD.l - 6} y={PAD.t + plotH + 3} textAnchor="end" className="fill-black/60 font-mono text-[11px]">0</text>

        {/* equilibrio */}
        {breakEven != null && breakEven <= m.capacity && (
          <g>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(breakEven)} y2={y(breakEven)} stroke="#FF3B00" strokeWidth={1.5} />
            <text x={PAD.l - 6} y={y(breakEven) + 3} textAnchor="end" className="font-mono text-[11px]" fill="#FF3B00">{breakEven}</text>
          </g>
        )}

        {/* objetivo lineal a aforo completo */}
        {m.target && (
          <line x1={x(m.target.from)} y1={y(0)} x2={x(m.target.to)} y2={y(m.capacity)} stroke="black" strokeOpacity={0.4} />
        )}

        {/* proyección */}
        {proj && <polyline points={proj} fill="none" stroke="black" strokeWidth={2} strokeDasharray="5 4" />}

        {/* real */}
        <polyline points={real} fill="none" stroke="black" strokeWidth={2.5} />
        <circle cx={x(dayIndex(m.days[m.days.length - 1].date))} cy={y(m.sold)} r={4} fill="black" />

        {/* hoy y evento */}
        <line x1={x(m.today)} x2={x(m.today)} y1={PAD.t} y2={PAD.t + plotH} stroke="black" strokeOpacity={0.25} strokeDasharray="2 3" />
        {m.eventIdx != null && (
          <line x1={x(m.eventIdx)} x2={x(m.eventIdx)} y1={PAD.t} y2={PAD.t + plotH} stroke="black" strokeWidth={1.5} />
        )}

        {/* ventas diarias */}
        {m.days.map((d) => {
          const h = (d.sold / m.maxDaily) * BARS_H
          const bw = Math.max(2, (plotW / (m.end - m.start)) * 0.7)
          return <rect key={d.date} x={x(dayIndex(d.date)) - bw / 2} y={PAD.t + plotH + 8 + BARS_H - h} width={bw} height={h} fill="black" />
        })}

        {/* fechas */}
        <text x={x(m.start)} y={H - 4} textAnchor="start" className="fill-black/60 font-mono text-[11px]">{fmtDay(m.start)}</text>
        {m.today > m.start && m.eventIdx !== m.today && (
          <text x={x(m.today)} y={H - 4} textAnchor="middle" className="fill-black/60 font-mono text-[11px]">hoy</text>
        )}
        {m.eventIdx != null && (
          <text x={x(m.eventIdx)} y={H - 4} textAnchor="end" className="font-mono text-[11px] font-bold">{fmtDay(m.eventIdx)}</text>
        )}
      </svg>
      <p className="font-mono text-[11px] uppercase tracking-widest text-black/60">Barras: entradas vendidas por día</p>

      <div className="mt-4 grid grid-cols-3 gap-px border border-black bg-black">
        <div className="bg-white p-3">
          <p className={LABEL}>Ritmo 7 días</p>
          <p className="mt-1 font-sans text-lg font-black">{m.rate.toLocaleString("es-ES", { maximumFractionDigits: 1 })}/día</p>
        </div>
        <div className="bg-white p-3">
          <p className={LABEL}>Objetivo hoy</p>
          <p className={`mt-1 font-sans text-lg font-black ${behind ? "text-[#c42e00]" : ""}`}>
            {m.targetNow != null ? `${Math.round(m.sold)} / ${Math.round(m.targetNow)}` : "—"}
          </p>
        </div>
        <div className="bg-white p-3">
          <p className={LABEL}>Proyección al evento</p>
          <p className="mt-1 font-sans text-lg font-black">
            {m.projectedAtEvent != null ? `${m.projectedAtEvent.toLocaleString("es-ES")} (${projPct}%)` : "—"}
          </p>
        </div>
      </div>

      {(behind || reachesBreakEven === false) && (
        <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">
          {behind && "[ ! ] Vas por debajo del ritmo para llenar a fecha del evento. "}
          {reachesBreakEven === false && "[ ! ] Al ritmo actual no se alcanza el punto de equilibrio."}
        </p>
      )}
      <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-black/60">
        Objetivo: línea recta hasta aforo completo el día del evento. Proyección: ritmo medio de los últimos 7 días.
      </p>
    </div>
  )
}
