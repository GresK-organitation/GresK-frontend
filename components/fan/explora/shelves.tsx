"use client"

import Link from "next/link"
import { distanceLabel, Poster, type FeedItem } from "@/components/fan/explora/feed-card"
import { shortDate } from "@/lib/discovery/artist-blurb"
import type { EventResponse } from "@/lib/api/types/event"

export function ShelfTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2 font-sans text-xl! font-black uppercase tracking-tight text-black">{children}</h2>
}

/** Carrusel de carteles de los conciertos de los próximos días. */
export function PosterShelf({ events, distances }: { events: EventResponse[]; distances: Map<string, number> }) {
  return (
    <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {events.map((e) => {
        const meters = distances.get(e.id)
        return (
          <Link key={e.id} href={`/events/${e.id}`} className="w-40 shrink-0 snap-start">
            <span className="relative block aspect-[4/5] overflow-hidden border border-black bg-black">
              <Poster image={e.coverImageUrl} name={e.title} width={320} />
              <span className="absolute left-0 top-0 bg-black px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                {shortDate(e.eventDate)}
              </span>
            </span>
            <span className="mt-1.5 block truncate font-sans text-sm font-black uppercase text-black">{e.title}</span>
            <span className="block truncate font-mono text-[11px] font-bold uppercase tracking-wider text-black/65">
              {[e.place, meters != null && distanceLabel(meters)].filter(Boolean).join(" · ")}
            </span>
          </Link>
        )
      })}
    </div>
  )
}

/** Rejilla de dos columnas para los recién llegados a GresK. */
export function NewcomerGrid({ items, onOpen }: { items: FeedItem[]; onOpen: (item: FeedItem) => void }) {
  if (items.length === 0) return null
  return (
    <section aria-label="Recién llegados">
      <ShelfTitle>Recién llegados</ShelfTitle>
      <div className="grid grid-cols-2 gap-3">
        {items.map((a) => (
          <Link key={a.artistId} href={`/descubre/${a.artistId}`} onClick={() => onOpen(a)} className="min-w-0">
            <span className="relative block aspect-[4/5] overflow-hidden border border-black bg-black">
              <Poster image={a.image} name={a.name} width={400} />
            </span>
            <span className="mt-1.5 block truncate font-sans text-sm font-black uppercase text-black">{a.name}</span>
            <span className="block truncate font-mono text-[11px] font-bold uppercase tracking-wider text-black/65">
              {a.subtitle}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
