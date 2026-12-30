import Link from "next/link"
import { QrCode } from "lucide-react"
import { fmtTime, type EnrichedTicket } from "@/hooks/use-enriched-tickets"
import { ticketNotice } from "@/lib/tickets/status"

const month = (d: Date) => d.toLocaleDateString("es-ES", { month: "short" }).replace(".", "")

/**
 * Entrada en pequeño: fecha, concierto y el talón del QR tras la línea de corte. Toda la tarjeta es el objetivo táctil.
 * La pendiente de pago y la cancelada no tienen QR que enseñar: llevan su aviso y abren la ficha del concierto.
 */
export function TicketCard({ ticket, event, past = false }: EnrichedTicket & { past?: boolean }) {
  const venue  = event ? (event.place ?? event.city ?? "—") : "—"
  const date   = event?.eventDate ? new Date(event.eventDate) : null
  const notice = ticketNotice(ticket)
  const usable = !past && !notice

  return (
    <Link
      href={notice ? `/events/${ticket.eventId}` : `/my-tickets/${ticket.id}?eventId=${ticket.eventId}`}
      className={`group flex min-h-24 items-stretch border-2 border-black bg-white transition-colors hover:bg-[#F4F1EA] ${usable ? "" : "border-dashed"}`}
    >
      <div className={`flex w-18 shrink-0 flex-col items-center justify-center ${usable ? "bg-black text-white" : "border-r border-black text-black"}`}>
        <span className="font-sans text-3xl font-black leading-none tracking-tighter">{date ? date.getDate() : "—"}</span>
        {date && <span className="mt-1 font-mono text-[11px] font-bold uppercase tracking-widest">{month(date)}</span>}
        {date && past && <span className="font-mono text-[10px] font-bold text-black/60">{date.getFullYear()}</span>}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-3 py-3">
        <h3 className="line-clamp-2 font-sans text-base! font-black! uppercase leading-tight! tracking-tight text-black">{event?.title ?? "Evento"}</h3>
        <p className="truncate font-sans text-sm text-black/65">{fmtTime(event?.eventDate)} · {venue}</p>
        {notice && <p className="font-sans text-sm font-bold text-[#c42e00]">{notice}</p>}
      </div>

      <div className="flex w-14 shrink-0 flex-col items-center justify-center gap-1 border-l-2 border-dashed border-black text-black group-hover:text-[#c42e00]">
        {usable && <QrCode className="h-6 w-6" aria-hidden />}
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest">{usable ? "QR" : "Ver"}</span>
      </div>
    </Link>
  )
}
