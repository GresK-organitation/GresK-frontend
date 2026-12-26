import { MapPin, X } from "lucide-react"
import type { CalendarEventResponse } from "@/lib/api/types/event"
import type { AgendaViewItem } from "@/lib/api/types/agenda"
import { AGENDA_TYPE_META } from "./agenda-meta"

const STATUS_META: Record<string, { label: string; className: string }> = {
  DRAFT:       { label: "Borrador",   className: "border-black/40 bg-white text-black/60" },
  PUBLISHED:   { label: "Publicado",  className: "border-black bg-black text-white" },
  LAST_MINUTE: { label: "En vivo",    className: "border-black bg-black text-white" },
  SOLD_OUT:    { label: "Agotado",    className: "border-black bg-black text-white" },
  COMPLETED:   { label: "Finalizado", className: "border-black/20 bg-[#F4F1EA] text-black/65" },
  CANCELLED:   { label: "Cancelado",  className: "border-[#FF3B00] bg-white text-[#c42e00]" },
}

/** Detalle del día elegido: eventos y, debajo, las entradas de agenda. */
export function DayPanel({ date, events, agenda, onClose }: {
  date: string
  events: CalendarEventResponse[]
  agenda: AgendaViewItem[]
  onClose: () => void
}) {
  return (
    <div className="border border-black bg-white p-5">
      {/* Panel header */}
      <div className="mb-4 flex items-start justify-between gap-2">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          {new Date(date + "T12:00:00").toLocaleDateString("es-ES", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
        <button
          aria-label="Cerrar el día"
          onClick={onClose}
          className="flex h-6 w-6 shrink-0 items-center justify-center border border-black transition-colors hover:bg-black hover:text-white"
        >
          <X className="h-3 w-3" />
        </button>
      </div>

      <div className="space-y-3">
        {/* Eventos GresK */}
        {events.map((event) => {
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
        {events.length > 0 && agenda.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="h-px flex-1 bg-black/15" />
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/65">Agenda</p>
            <div className="h-px flex-1 bg-black/15" />
          </div>
        )}

        {/* Entradas de agenda */}
        {agenda.map((item) => {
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
  )
}
