import type { CalendarEventResponse } from "@/lib/api/types/event"
import type { AgendaViewItem } from "@/lib/api/types/agenda"
import type { ReactNode } from "react"
import { AGENDA_TYPE_META, heatmapStyle } from "./agenda-meta"

/** Un día del mes: sombreado por ocupación, con hasta dos entradas y el resto contado. */
export function DayCell({ day, dateStr, events, agenda, occupancy, isToday, isSelected, onSelect }: {
  day: number
  dateStr: string
  events: CalendarEventResponse[]
  agenda: AgendaViewItem[]
  /** Porcentaje medio de ocupación; sin dato, sin sombreado. */
  occupancy: number | undefined
  isToday: boolean
  isSelected: boolean
  onSelect: () => void
}) {
  const hasContent = events.length > 0 || agenda.length > 0
  const textOnDark = occupancy !== undefined && occupancy > 55

  return (
    <div
      onClick={() =>
        hasContent && onSelect()
      }
      style={{
        ...(occupancy !== undefined ? heatmapStyle(occupancy) : {}),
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
        {events.slice(0, 2).map((event) => (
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
        {agenda.slice(0, Math.max(0, 2 - events.length)).map((item) => {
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
        {events.length + agenda.length > 2 && (
          <p
            className={[
              "text-[8px] font-bold",
              textOnDark ? "text-white/60" : "text-black/65",
            ].join(" ")}
          >
            +{events.length + agenda.length - 2} más
          </p>
        )}
      </div>
    </div>
  )
}

/** Con contenido (`open` no nulo) es un botón; un día vacío solo enseña su número. */
function DayNumber({ day, open, className, children }: {
  day: string
  open: boolean | null
  className: string
  children: ReactNode
}) {
  if (open === null) return <span className={className}>{children}</span>
  const name = new Date(`${day}T00:00:00`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })
  return <button type="button" aria-expanded={open} aria-label={`Ver el ${name}`} className={className}>{children}</button>
}
