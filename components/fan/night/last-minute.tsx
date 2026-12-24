"use client"

import Image from "next/image"
import Link from "next/link"
import { formatPrice } from "@/lib/utils/format"
import { formatDistance, hhmm, untilLabel } from "@/lib/utils/night"
import { offerReason, type PlanItem } from "@/components/fan/night/use-night-plan"

const STRIPES = "bg-[repeating-linear-gradient(135deg,#2a2a2a_0_8px,#222_8px_16px)]"

function Meta({ item }: { item: PlanItem }) {
  const place = item.event.place ?? item.event.city
  const where =
    item.nearTicketMeters != null
      ? `a ${formatDistance(item.nearTicketMeters)} de tu concierto`
      : item.userMeters != null
        ? formatDistance(item.userMeters)
        : null
  return [place, where].filter(Boolean).join(" · ")
}

function Prices({ item, dark }: { item: PlanItem; dark?: boolean }) {
  return (
    <span className="font-mono text-sm font-bold">
      <span className={`mr-1.5 line-through ${dark ? "text-white/55" : "text-black/55"}`}>{formatPrice(item.event.amount)}</span>
      {item.event.discountedAmount === 0 ? "Gratis" : formatPrice(item.event.discountedAmount)}
    </span>
  )
}

/** Tarjeta del carrusel (2 ofertas o más). */
function OfferCard({ item, now }: { item: PlanItem; now: number }) {
  const { event } = item
  const why = offerReason(item)
  return (
    <article className="w-[85%] max-w-80 shrink-0 snap-start border border-black bg-black text-white">
      <div className={`relative h-32 overflow-hidden ${STRIPES}`}>
        {event.coverImageUrl && <Image src={event.coverImageUrl} alt="" fill sizes="320px" className="object-cover grayscale" />}
        <span className="absolute left-2.5 top-2.5 bg-[#FF3B00] px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black">
          −{item.discountPercent}% · quedan {event.availableCapacity}
        </span>
      </div>
      <div className="p-3">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00]">
          Empieza en {untilLabel(item.start, now)} · {hhmm(item.start)}
        </p>
        <h3 className="mt-1.5 line-clamp-2 font-sans text-2xl! font-black! uppercase leading-[0.95]! tracking-tight">{event.title}</h3>
        <p className="mt-1.5 truncate font-mono text-[11px] font-bold uppercase tracking-widest text-white/70">
          <Meta item={item} />
        </p>
        {why && <p className="mt-0.5 truncate font-mono text-[11px] font-bold uppercase tracking-widest text-white">{why}</p>}
        <div className="mt-3 flex items-center justify-between gap-3">
          <Prices item={item} dark />
          <Link
            href={`/events/${event.id}`}
            className="inline-flex min-h-11 items-center bg-[#FF3B00] px-3.5 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-white"
          >
            [ Comprar -&gt; ]
          </Link>
        </div>
      </div>
    </article>
  )
}

/** Una sola oferta: fila ancha y compacta, sin carrusel. */
function OfferRow({ item, now }: { item: PlanItem; now: number }) {
  const { event } = item
  const why = offerReason(item)
  return (
    <>
      <Link href={`/events/${event.id}`} className="group flex border border-black bg-white text-black">
        <span className={`relative w-24 shrink-0 overflow-hidden ${STRIPES}`}>
          {event.coverImageUrl && <Image src={event.coverImageUrl} alt="" fill sizes="96px" className="object-cover grayscale" />}
        </span>
        <span className="min-w-0 flex-1 px-3 py-2.5">
          <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-[#c42e00]">
            Empieza en {untilLabel(item.start, now)} · quedan {event.availableCapacity}
          </span>
          <span className="mt-1 block truncate font-sans text-xl font-black uppercase leading-[0.95] tracking-tight group-hover:text-[#c42e00]">
            {event.title}
          </span>
          <span className="mt-1 block truncate font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
            <Meta item={item} />
          </span>
          <span className="mt-2 block">
            <Prices item={item} /> <span className="font-mono text-sm font-bold">· −{item.discountPercent}%</span>
          </span>
        </span>
      </Link>
      {why && (
        <p className="mt-2 font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">Te lo enseñamos porque: {why.toLowerCase()}</p>
      )}
    </>
  )
}

/**
 * Última hora destacada arriba de Mi Noche. Sin ofertas no se pinta nada; con una, una fila
 * compacta; con varias, un carrusel ordenado por lo que más encaja contigo.
 */
export function LastMinute({ offers, now }: { offers: PlanItem[]; now: number }) {
  if (offers.length === 0) return null
  return (
    <section aria-label="Última hora" className="mt-6">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-mono text-xs! font-bold! uppercase leading-normal! tracking-widest! text-black">
          <span aria-hidden className="h-2.5 w-2.5 bg-[#FF3B00]" />
          Última hora{offers.length > 1 && ` · ${offers.length}`}
        </h2>
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Próximas 48 h</span>
      </div>
      {offers.length === 1 ? (
        <OfferRow item={offers[0]} now={now} />
      ) : (
        <div className="-mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-4 px-4 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {offers.map((o) => (
            <OfferCard key={o.event.id} item={o} now={now} />
          ))}
        </div>
      )}
    </section>
  )
}
