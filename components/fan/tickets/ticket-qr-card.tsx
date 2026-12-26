"use client"

import Image from "next/image"
import { useEffect, useState } from "react"
import Link from "next/link"
import { Maximize2, QrCode } from "lucide-react"
import { getTicketQrImage } from "@/lib/api/ticket"
import { Perforation } from "@/components/fan/tickets/ticket-parts"
import { SkeletonBlock } from "@/components/ui/editorial"
import { fmtTime, whenLabel, type EnrichedTicket } from "@/hooks/use-enriched-tickets"

function TicketQrSlide({
  ticket,
  event,
  now,
  position,
  className = "",
}: EnrichedTicket & { now: number; position?: string; className?: string }) {
  const [qrUrl, setQrUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    let url: string | null = null
    getTicketQrImage(ticket.id)
      .then((u) => {
        url = u
        if (cancelled) URL.revokeObjectURL(u)
        else setQrUrl(u)
      })
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [ticket.id])

  const { label } = whenLabel(event?.eventDate, now)
  const href = `/my-tickets/${ticket.id}?eventId=${ticket.eventId}`

  return (
    <Link href={href} className={`group block border-2 border-black bg-white ${className}`}>
      <div className="flex items-center justify-between gap-2 bg-[#FF3B00] px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black">
        <span>[ {label} ]</span>
        {position && <span>{position}</span>}
      </div>

      <div className="flex flex-col items-center px-4 pb-5 pt-5">
        <div className="flex aspect-square w-full max-w-60 items-center justify-center bg-white">
          {qrUrl ? (
            <Image src={qrUrl} alt="Código QR de tu entrada" width={240} height={240} className="h-full w-full object-contain" />
          ) : failed ? (
            <div className="px-3 text-center font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              <QrCode className="mx-auto mb-2 h-8 w-8" />
              No se pudo cargar. Toca para reintentar.
            </div>
          ) : (
            <SkeletonBlock className="h-full border-0" />
          )}
        </div>
      </div>

      <Perforation />

      <div className="flex flex-col items-center px-4 pb-4 pt-4">
        <h2 className="w-full truncate text-center font-sans text-lg! font-black uppercase leading-tight tracking-tight text-black">
          {event?.title ?? "Tu entrada"}
        </h2>
        <p className="mt-1 w-full truncate text-center font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          {fmtTime(event?.eventDate)} · {event?.place ?? event?.city ?? "—"}
        </p>
        <span className="mt-3 inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-black/60 group-hover:text-[#c42e00]">
          <Maximize2 className="h-3 w-3" /> Ampliar
        </span>
      </div>
    </Link>
  )
}

/** QR a la vista el día del evento: una tarjeta, o un carrusel con snap si hay varias entradas. */
export function TicketQrCards({ items, now }: { items: EnrichedTicket[]; now: number }) {
  if (items.length === 1) return <TicketQrSlide {...items[0]} now={now} />

  return (
    <div className="-mx-4 flex snap-x snap-mandatory scroll-pl-4 gap-3 overflow-x-auto px-4 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden">
      {items.map((it, i) => (
        <TicketQrSlide
          key={it.ticket.id}
          {...it}
          now={now}
          position={`${i + 1}/${items.length}`}
          className="w-[85%] shrink-0 snap-start"
        />
      ))}
    </div>
  )
}
