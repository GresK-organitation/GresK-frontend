"use client"

import Image from "next/image"
import Link from "next/link"
import { ChevronDown, QrCode } from "lucide-react"
import { genreLabel } from "@/lib/utils/night-query"
import { formatPrice } from "@/lib/utils/format"
import { formatDistance, hhmm, untilLabel } from "@/lib/utils/night"
import type { PlanItem } from "@/components/fan/night/use-night-plan"

export function Tag({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={`px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest ${className}`}>
      {children}
    </span>
  )
}

export function NowMarker({ now }: { now: number }) {
  return (
    <li className="relative flex items-center py-3" aria-label="Ahora">
      <span className="w-14 shrink-0 text-right font-mono text-xs font-black text-[#FF3B00]">{hhmm(now)}</span>
      <span aria-hidden className="relative z-10 ml-[0.6rem] mr-3 h-3 w-3 shrink-0 animate-pulse bg-[#FF3B00]" />
      <span className="h-0.5 flex-1 bg-[#FF3B00]" />
      <span className="ml-2 font-mono text-[10px] font-black uppercase tracking-widest text-[#FF3B00]">Ahora</span>
    </li>
  )
}

/** Una fila de la línea de tiempo: hora, nodo, etiquetas, título tipo cartel y precio. Se despliega al tocarla. */
export function TimelineRow({
  item,
  now,
  open,
  onToggle,
}: {
  item: PlanItem
  now: number
  open: boolean
  onToggle: () => void
}) {
  const { event, start, hasTicket, flash, reason } = item
  const started = start <= now
  const price = flash ? event.discountedAmount! : event.amount
  const place = event.place ?? event.city
  const where =
    item.nearTicketMeters != null
      ? `a ${formatDistance(item.nearTicketMeters)} de tu concierto`
      : item.userMeters != null
        ? formatDistance(item.userMeters)
        : null

  return (
    <li className="relative">
      <button type="button" onClick={onToggle} aria-expanded={open} className="group flex w-full items-start py-4 text-left">
        <span className="w-14 shrink-0 pt-1 text-right font-mono text-sm font-black text-black">{hhmm(start)}</span>
        <span
          aria-hidden
          className={`relative z-10 ml-[0.5rem] mr-4 mt-1.5 h-3.5 w-3.5 shrink-0 border-2 border-black ${
            hasTicket ? "bg-[#FF3B00]" : flash ? "bg-black" : reason ? "bg-white" : "bg-[#F4F1EA]"
          }`}
        />
        <span className="min-w-0 flex-1">
          <span className="mb-1.5 flex flex-wrap gap-1.5 empty:hidden">
            {hasTicket && (
              <Tag className="bg-[#FF3B00] text-black">
                <QrCode className="mr-1 inline h-3 w-3" />
                Tu entrada
              </Tag>
            )}
            {started && <Tag className="bg-black text-white">En curso</Tag>}
            {flash && !started && <Tag className="bg-black text-white">Última hora · −{item.discountPercent}%</Tag>}
            {reason && <Tag className="border border-black bg-white text-black">Para ti · {reason}</Tag>}
          </span>

          <span className="block font-sans text-2xl! font-black uppercase leading-[0.95] tracking-tight text-black group-hover:text-[#FF3B00]">
            {event.title}
          </span>
          <span className="mt-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            {[place, where].filter(Boolean).join(" · ")}
          </span>
          {flash && !started && (
            <span className="mt-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">
              {start - now < 86_400_000 ? `Empieza en ${untilLabel(start, now)} · ` : ""}quedan {event.availableCapacity}
            </span>
          )}
        </span>
        <span className="ml-3 flex shrink-0 flex-col items-end gap-2 pt-1">
          <span className="font-mono text-sm font-bold text-black">
            {flash && <span className="mr-1 text-black/55 line-through">{formatPrice(event.amount)}</span>}
            {price === 0 ? "Gratis" : formatPrice(price)}
          </span>
          <ChevronDown className={`h-4 w-4 text-black/60 transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>

      {open && (
        <div className="mb-4 ml-20 border border-black bg-white">
          {event.coverImageUrl && (
            <div className="relative aspect-video w-full overflow-hidden border-b border-black bg-black/5">
              <Image src={event.coverImageUrl} alt="" fill sizes="(max-width: 576px) 100vw, 576px" className="object-cover grayscale" />
            </div>
          )}
          <div className="p-3">
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              {event.genres?.slice(0, 2).map(genreLabel).join(" · ")}
              {event.artists?.length ? ` · ${event.artists.map((a) => a.name).join(", ")}` : ""}
            </p>
            <Link
              href={`/events/${event.id}`}
              className="mt-3 flex min-h-11 w-full items-center justify-center border-2 border-black bg-black px-4 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
            >
              [ VER EVENTO -&gt; ]
            </Link>
          </div>
        </div>
      )}
    </li>
  )
}
