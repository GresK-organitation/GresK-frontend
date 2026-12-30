"use client"

import { useState, useEffect, useCallback } from "react"
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react"
import { getCalendarEvents, getCalendarHeatmap } from "@/lib/api/event"
import { loadFailed } from "@/lib/toast"
import type { CalendarEventResponse } from "@/lib/api/types/event"
import { heatmapStyle } from "@/components/promoter/calendar/agenda-meta"
import { DayCell } from "@/components/promoter/calendar/day-cell"
import { DayPanel } from "@/components/promoter/calendar/day-panel"
import { getAgendaView } from "@/lib/api/agenda"
import type { AgendaViewItem } from "@/lib/api/types/agenda"

const DAY_LABELS = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"]

const MONTH_NAMES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
]

function localDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function pad(n: number) {
  return String(n).padStart(2, "0")
}

type CalendarCell = { day: number; dateStr: string } | null

function buildGrid(year: number, month: number): CalendarCell[] {
  const firstDow = new Date(year, month - 1, 1).getDay() // 0=Sun
  const startOffset = (firstDow + 6) % 7 // Mon-indexed (0=Mon … 6=Sun)
  const daysInMonth = new Date(year, month, 0).getDate()

  const cells: CalendarCell[] = []
  for (let i = 0; i < startOffset; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, dateStr: `${year}-${pad(month)}-${pad(d)}` })
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export function PromoterCalendar() {
  const today = new Date()
  const todayStr = localDateStr(today)

  const [year, setYear]   = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth() + 1)

  const [eventsByDate, setEventsByDate] = useState<Map<string, CalendarEventResponse[]>>(new Map())
  const [agendaByDate, setAgendaByDate] = useState<Map<string, AgendaViewItem[]>>(new Map())
  const [heatmap, setHeatmap]           = useState<Map<string, number>>(new Map())
  const [loading, setLoading]           = useState(true)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setSelectedDate(null)
    const daysInMonth = new Date(year, month, 0).getDate()
    const from = `${year}-${pad(month)}-01`
    const to   = `${year}-${pad(month)}-${pad(daysInMonth)}`
    try {
      const [cal, hm, agenda] = await Promise.all([
        getCalendarEvents(from, to),
        getCalendarHeatmap(year, month),
        getAgendaView(from, to, ["TASK", "APPOINTMENT", "REMINDER"]),
      ])

      const map = new Map<string, CalendarEventResponse[]>()
      cal.events.forEach((e) => {
        const d = localDateStr(new Date(e.eventDate))
        if (!map.has(d)) map.set(d, [])
        map.get(d)!.push(e)
      })
      setEventsByDate(map)

      const agMap = new Map<string, AgendaViewItem[]>()
      agenda.items.forEach((item) => {
        if (!item.startAt) return
        const d = localDateStr(new Date(item.startAt))
        if (!agMap.has(d)) agMap.set(d, [])
        agMap.get(d)!.push(item)
      })
      setAgendaByDate(agMap)

      const hmMap = new Map<string, number>()
      hm.days.forEach((d) => hmMap.set(d.date, d.avgOccupationPercentage))
      setHeatmap(hmMap)
    } catch {
      loadFailed("los datos del calendario")()
    } finally {
      setLoading(false)
    }
  }, [year, month])

  useEffect(() => { load() }, [load])

  const prevMonth = () => {
    if (month === 1) { setYear((y) => y - 1); setMonth(12) }
    else setMonth((m) => m - 1)
  }
  const nextMonth = () => {
    if (month === 12) { setYear((y) => y + 1); setMonth(1) }
    else setMonth((m) => m + 1)
  }

  const cells = buildGrid(year, month)
  const rows: CalendarCell[][] = []
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7))

  const selectedEvents = selectedDate ? (eventsByDate.get(selectedDate) ?? []) : []
  const selectedAgenda = selectedDate ? (agendaByDate.get(selectedDate) ?? []) : []

  return (
    <section>
      {/* ── Header ───────────────────────────────────────── */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-black" />
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-black/65">
              {"// Calendario de eventos"}
            </p>
          </div>
          <h2 className="mt-1 font-sans text-3xl font-black uppercase tracking-tight text-black">
            {MONTH_NAMES[month - 1]} <span className="text-[#FF3B00]">/</span> {year}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={prevMonth}
            aria-label="Mes anterior"
            className="flex h-9 w-9 items-center justify-center border-2 border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={nextMonth}
            aria-label="Mes siguiente"
            className="flex h-9 w-9 items-center justify-center border-2 border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ── Main: grid + panel ───────────────────────────── */}
      <div className="flex items-start gap-4">

        {/* Calendar grid */}
        <div className="min-w-0 flex-1 overflow-hidden border border-black bg-white">
          {/* Day-of-week header */}
          <div className="grid grid-cols-7 border-b border-black bg-black">
            {DAY_LABELS.map((label) => (
              <div
                key={label}
                className="py-2.5 text-center font-mono text-[11px] font-bold uppercase tracking-widest text-white"
              >
                {label}
              </div>
            ))}
          </div>

          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <p className="font-mono text-xs uppercase tracking-widest text-black/65">Cargando…</p>
            </div>
          ) : (
            <div className="divide-y divide-black/15">
              {rows.map((row, rowIdx) => (
                <div key={rowIdx} className="grid grid-cols-7 divide-x divide-black/15">
                  {row.map((cell, colIdx) => {
                    if (!cell) {
                      return (
                        <div
                          key={colIdx}
                          className="min-h-[76px] bg-[#F4F1EA]"
                        />
                      )
                    }

                    const { dateStr } = cell
                    return (
                      <DayCell
                        key={dateStr}
                        {...cell}
                        events={eventsByDate.get(dateStr) ?? []}
                        agenda={agendaByDate.get(dateStr) ?? []}
                        occupancy={heatmap.get(dateStr)}
                        isToday={dateStr === todayStr}
                        isSelected={dateStr === selectedDate}
                        onSelect={() => setSelectedDate(dateStr === selectedDate ? null : dateStr)}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Side panel */}
        <div className="w-64 shrink-0 xl:w-72">
          {selectedDate && (selectedEvents.length > 0 || selectedAgenda.length > 0) ? (
            <DayPanel
              date={selectedDate}
              events={selectedEvents}
              agenda={selectedAgenda}
              onClose={() => setSelectedDate(null)}
            />
          ) : (
            <div className="flex flex-col items-center justify-center border border-dashed border-black/40 bg-[#F4F1EA] px-4 py-12 text-center">
              <Calendar className="h-6 w-6 text-black/55" />
              <p className="mt-3 font-mono text-xs font-bold uppercase tracking-widest text-black/60">
                Selecciona un día
              </p>
              <p className="mt-1 text-xs text-black/60">con eventos o entradas para ver el detalle</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Heatmap legend ───────────────────────────────── */}
      <div className="mt-4 flex items-center gap-2">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
          Ocupación:
        </p>
        <div className="flex items-center gap-0.5">
          {[0, 20, 40, 60, 80, 100].map((pct) => (
            <div
              key={pct}
              style={pct === 0 ? { backgroundColor: "#f9fafb" } : heatmapStyle(pct)}
              className="h-3 w-5 border border-black/30"
            />
          ))}
        </div>
        <span className="font-mono text-[11px] text-black/65">0 %</span>
        <span className="font-mono text-[11px] text-black/55">-&gt;</span>
        <span className="font-mono text-[11px] text-black/65">100 %</span>
      </div>
    </section>
  )
}
