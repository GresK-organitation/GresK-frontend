import Link from "next/link"
import Image from "next/image"
import { QrCode, Ticket } from "lucide-react"
import { fmtDate, fmtTime, type EnrichedTicket } from "@/hooks/use-enriched-tickets"
import { ticketNotice } from "@/lib/tickets/status"

/**
 * Toda la tarjeta es el objetivo táctil (no solo un botón pequeño). La pendiente de pago y la cancelada
 * no tienen QR que enseñar: llevan su aviso y abren la ficha del concierto.
 */
export function TicketCard({ ticket, event, past = false }: EnrichedTicket & { past?: boolean }) {
  const title    = event?.title ?? "Evento"
  const venue    = event ? (event.place ?? event.city ?? "—") : "—"
  const imageUrl = event?.coverImageUrl ?? null
  const notice   = ticketNotice(ticket)

  return (
    <Link
      href={notice ? `/events/${ticket.eventId}` : `/my-tickets/${ticket.id}?eventId=${ticket.eventId}`}
      className={`group flex min-h-24 items-stretch border border-black bg-white transition-colors hover:bg-[#F4F1EA] ${
        past ? "border-black/40" : ""
      }`}
    >
      {imageUrl ? (
        <div className="relative w-20 shrink-0 overflow-hidden border-r border-black">
          <Image src={imageUrl} alt="" fill sizes="80px" className="object-cover grayscale" />
        </div>
      ) : (
        <div className="flex w-20 shrink-0 items-center justify-center border-r border-black bg-black/5">
          <Ticket className="h-6 w-6 text-black/60" />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-3">
        <h3 className="truncate font-sans text-sm! font-black uppercase leading-tight tracking-tight text-black">
          {title}
        </h3>
        <p className="truncate font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          {fmtDate(event?.eventDate)} · {fmtTime(event?.eventDate)}
        </p>
        <p className="truncate font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">{venue}</p>
        {notice && <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">{notice}</p>}
      </div>

      <div className="flex w-14 shrink-0 flex-col items-center justify-center gap-1 border-l border-black bg-black text-white transition-colors group-hover:bg-[#FF3B00] group-hover:text-black">
        {!notice && <QrCode className="h-5 w-5" />}
        <span className="font-mono text-[9px] font-bold uppercase tracking-widest">{past || notice ? "Ver" : "QR"}</span>
      </div>
    </Link>
  )
}
