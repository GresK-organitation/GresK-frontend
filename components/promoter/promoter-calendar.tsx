"use client"

import { useState, useEffect, useCallback } from "react"
import { ChevronLeft, ChevronRight, Calendar, MapPin, X, CheckSquare, Clock, Bell } from "lucide-react"
import { getCalendarEvents, getCalendarHeatmap } from "@/lib/api/event"
import type { CalendarEventResponse } from "@/lib/api/types/event"
import { getAgendaView } from "@/lib/api/agenda"
import type { AgendaViewItem } from "@/lib/api/types/agenda"

const DAY_LABELS = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"]

const MONTH_NAMES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
]

const STATUS_META: Record<string, { label: string; className: string }> = {
  DRAFT:       { label: "Borrador",   className: "border-black/40 bg-white text-black/60" },
  PUBLISHED:   { label: "Publicado",  className: "border-black bg-black text-white" },
  LAST_MINUTE: { label: "En vivo",    className: "border-black bg-black text-white" },
  SOLD_OUT:    { label: "Agotado",    className: "border-black bg-black text-white" },
  COMPLETED:   { label: "Finalizado", className: "border-black/20 bg-[#F4F1EA] text-black/65" },
  CANCELLED:   { label: "Cancelado",  className: "border-[#FF3B00] bg-white text-[#c42e00]" },
}

const AGENDA_TYPE_META: Record<string, { label: string; icon: React.ElementType; pill: string }> = {
  TASK:        { label: "Tarea",        icon: CheckSquare, pill: "bg-black text-white" },
  APPOINTMENT: { label: "Cita",         icon: Clock,       pill: "border border-black bg-white text-black" },
  REMINDER:    { label: "Recordatorio", icon: Bell,        pill: "border border-[#FF3B00] bg-white text-[#c42e00]" },
}

function localDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function heatmapStyle(pct: number): React.CSSProperties {
  // 0% → white (255,255,255) · 100% → dark gray (60,60,60)
  const v = Math.round(255 - (pct / 100) * 195)
  return { backgroundColor: `rgb(${v},${v},${v})` }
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
    } catch (err) {
      console.error(err)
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

                    const { day, dateStr } = cell
                    const dayEvents  = eventsByDate.get(dateStr) ?? []
                    const dayAgenda  = agendaByDate.get(dateStr) ?? []
                    const hmPct      = heatmap.get(dateStr)
                    const hasContent = dayEvents.length > 0 || dayAgenda.length > 0
                    const isToday    = dateStr === todayStr
                    const isSelected = selectedDate === dateStr

                    const textOnDark = hmPct !== undefined && hmPct > 55

                    return (
                      <div
                        key={dateStr}
                        onClick={() =>
                          hasContent && setSelectedDate(isSelected ? null : dateStr)
                        }
                        style={{
                          ...(hmPct !== undefined ? heatmapStyle(hmPct) : {}),
                          ...(isSelected
                            ? { outline: "2px solid black", outlineOffset: "-2px" }
                            : {}),
                        }}
                        className={[
                          "min-h-[76px] p-1.5 transition-colors",
                          hasContent ? "cursor-pointer hover:brightness-95" : "",
                        ]
                          .join(" ")
                          .trim()}
                      >
                        {/* El número es el botón para el teclado: su clic sube a la celda, que abre el día. */}
                        <DayNumber
                          day={dateStr}
                          open={hasContent ? isSelected : null}
                          className={[
                            "mb-0.5 inline-flex h-5 w-5 items-center justify-center font-mono text-[11px] font-bold",
                            isToday
                              ? "bg-[#FF3B00] text-black"
                              : textOnDark
                              ? "text-white/70"
                              : "text-black/60",
                            hasContent && !isToday
                              ? textOnDark
                                ? "text-white font-black"
                                : "text-black font-black"
                              : "",
                          ]
                            .join(" ")
                            .trim()}
                        >
                          {day}
                        </DayNumber>

                        {/* Pills: eventos GresK + entradas de agenda */}
                        <div className="space-y-0.5">
                          {/* Eventos GresK */}
                          {dayEvents.slice(0, 2).map((event) => (
                            <div
                              key={event.id}
                              className={[
                                "truncate px-1 py-0.5 text-[9px] font-bold leading-tight",
                                textOnDark
                                  ? "bg-white/20 text-white"
                                  : "bg-black/10 text-black",
                              ].join(" ")}
                            >
                              {event.title}
                            </div>
                          ))}

                          {/* Entradas de agenda (coloreadas) */}
                          {dayAgenda.slice(0, Math.max(0, 2 - dayEvents.length)).map((item) => {
                            const meta = AGENDA_TYPE_META[item.type] ?? AGENDA_TYPE_META.TASK
                            const Icon = meta.icon
                            return (
                              <div
                                key={item.id}
                                className={`flex items-center gap-0.5 truncate px-1 py-0.5 text-[9px] font-bold leading-tight ${meta.pill}`}
                              >
                                <Icon className="h-2 w-2 shrink-0" />
                                <span className="truncate">{item.title}</span>
                              </div>
                            )
                          })}

                          {/* Overflow total */}
                          {dayEvents.length + dayAgenda.length > 2 && (
                            <p
                              className={[
                                "text-[8px] font-bold",
                                textOnDark ? "text-white/60" : "text-black/65",
                              ].join(" ")}
                            >
                              +{dayEvents.length + dayAgenda.length - 2} más
                            </p>
                          )}
                        </div>
                      </div>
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
            <div className="border border-black bg-white p-5">
              {/* Panel header */}
              <div className="mb-4 flex items-start justify-between gap-2">
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                  {new Date(selectedDate + "T12:00:00").toLocaleDateString("es-ES", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </p>
                <button
                  aria-label="Cerrar el día"
                  onClick={() => setSelectedDate(null)}
                  className="flex h-6 w-6 shrink-0 items-center justify-center border border-black transition-colors hover:bg-black hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>

              <div className="space-y-3">
                {/* Eventos GresK */}
                {selectedEvents.map((event) => {
                  const meta = STATUS_META[event.status] ?? STATUS_META["DRAFT"]
                  return (
                    <div
                      key={event.id}
                      className="border border-black/20 bg-[#F4F1EA] p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/65">
                            {event.genre}
                          </p>
                          <p className="mt-0.5 text-sm font-black leading-tight text-black">
                            {event.title}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest ${meta.className}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      {(event.venue || event.city) && (
                        <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-black/60">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {[event.venue, event.city].filter(Boolean).join(", ")}
                        </p>
                      )}
                      <div className="mt-3 space-y-1">
                        <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-widest">
                          <span className="text-black/65">Vendido</span>
                          <span className="text-black">{event.soldPercentage}%</span>
                        </div>
                        <div className="relative h-1.5 w-full overflow-hidden border border-black bg-white">
                          <div
                            className="absolute inset-y-0 left-0 bg-black transition-all duration-700 ease-out"
                            style={{ width: `${event.soldPercentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )
                })}

                {/* Separador si hay ambos tipos */}
                {selectedEvents.length > 0 && selectedAgenda.length > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="h-px flex-1 bg-black/15" />
                    <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/65">Agenda</p>
                    <div className="h-px flex-1 bg-black/15" />
                  </div>
                )}

                {/* Entradas de agenda */}
                {selectedAgenda.map((item) => {
                  const meta = AGENDA_TYPE_META[item.type] ?? AGENDA_TYPE_META.TASK
                  const Icon = meta.icon
                  return (
                    <div
                      key={item.id}
                      className={`p-3 ${meta.pill}`}
                    >
                      <div className="flex items-start gap-2">
                        <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className={`text-[9px] font-bold uppercase tracking-widest opacity-70`}>
                            {meta.label}
                          </p>
                          <p className={`mt-0.5 text-sm font-black leading-tight ${item.completed ? "line-through opacity-50" : ""}`}>
                            {item.title}
                          </p>
                          {item.startAt && !item.allDay && (
                            <p className="mt-0.5 text-[11px] font-medium opacity-70">
                              {new Date(item.startAt).toLocaleTimeString("es-ES", {
                                hour: "2-digit", minute: "2-digit",
                              })}
                              {item.endAt && ` → ${new Date(item.endAt).toLocaleTimeString("es-ES", {
                                hour: "2-digit", minute: "2-digit",
                              })}`}
                            </p>
                          )}
                          {item.label && (
                            <span className="mt-1 inline-block border border-current px-2 py-0.5 text-[9px] font-bold">
                              {item.label}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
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

/** Con contenido (`open` no nulo) es un botón; un día vacío solo enseña su número. */
function DayNumber({ day, open, className, children }: {
  day: string
  open: boolean | null
  className: string
  children: React.ReactNode
}) {
  if (open === null) return <span className={className}>{children}</span>
  const name = new Date(`${day}T00:00:00`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })
  return <button type="button" aria-expanded={open} aria-label={`Ver el ${name}`} className={className}>{children}</button>
}
