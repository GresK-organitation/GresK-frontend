"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Poster } from "@/components/fan/explora/feed-card"
import { ShelfTitle } from "@/components/fan/explora/shelves"
import { useArtistPhoto } from "@/hooks/use-artist-photo"
import { getEvent } from "@/lib/api/event"
import { getEventReviews } from "@/lib/api/review"
import type { ReviewResponse } from "@/lib/api/types/review"
import { getMostDiscussedEvents, getMostVisitedVenues, getTopRatedArtists } from "@/lib/api/trends"
import type { ArtistTopRated, VenueMostVisited } from "@/lib/api/types/trends"

/**
 * El pulso de la comunidad, repartido por Explora en tres bloques. Solo datos reales:
 * un bloque sin datos no se pinta.
 */
export interface Pulse {
  top: ArtistTopRated[]
  venues: VenueMostVisited[]
  review: { review: ReviewResponse; eventTitle: string; href: string; cta: string } | null
}

const DAY_MS = 24 * 60 * 60 * 1000
const MIN_REVIEWS = 3
const EMPTY: Pulse = { top: [], venues: [], review: null }

// Se recuerda entre visitas para que la posición del recorrido no cambie al volver de una ficha.
let cache: Pulse = EMPTY
let cacheOwner = ""

/** Los últimos 30 días; si no hay nada, el último año. */
async function recent<T>(load: (range: { from: string; to: string; limit: number }) => Promise<T[]>): Promise<T[]> {
  const now = Date.now()
  for (const days of [30, 365]) {
    const rows = await load({
      from: new Date(now - days * DAY_MS).toISOString(),
      to: new Date(now).toISOString(),
      limit: 3,
    })
    if (rows.length > 0) return rows
  }
  return []
}

/** La reseña con más votos y con texto de los conciertos más comentados. Leer reseñas exige sesión. */
async function loadReview(): Promise<Pulse["review"]> {
  for (const discussed of await recent(getMostDiscussedEvents)) {
    const reviews = await getEventReviews(discussed.eventId)
    const best = reviews
      .filter((r) => r.status !== "HIDDEN" && r.comment?.trim())
      .sort((a, b) => b.likeCount - a.likeCount)[0]
    if (!best) continue
    const event = await getEvent(discussed.eventId).catch(() => null)
    const artist = event?.artists?.[0]
    return {
      review: best,
      eventTitle: discussed.eventTitle,
      href: artist ? `/descubre/${artist.id}` : `/events/${discussed.eventId}`,
      cta: artist ? `Conocer a ${artist.name}` : "Ver el concierto",
    }
  }
  return null
}

export function usePulse(sessionKey: string): Pulse {
  const [pulse, setPulse] = useState<Pulse>(cacheOwner === sessionKey ? cache : EMPTY)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getTopRatedArtists({ minReviews: MIN_REVIEWS, limit: 3 }).catch(() => []),
      recent(getMostVisitedVenues).catch(() => []),
      loadReview().catch(() => null),
    ]).then(([top, venues, review]) => {
      if (cancelled) return
      cache = { top, venues, review }
      cacheOwner = sessionKey
      setPulse(cache)
    })
    return () => {
      cancelled = true
    }
  }, [sessionKey])

  return pulse
}

function TopRow({ artist }: { artist: ArtistTopRated }) {
  const image = useArtistPhoto(artist.artistId)

  return (
    <li className="border-t border-black/15">
      <Link href={`/descubre/${artist.artistId}`} className="flex min-h-16 items-center gap-3 py-2">
        <span className="relative h-12 w-12 shrink-0 overflow-hidden bg-black">
          <Poster key={image} image={image ?? null} name={artist.artistName} width={160} />
        </span>
        <span className="min-w-0 flex-1 truncate font-sans text-base font-black uppercase text-black">
          {artist.artistName}
        </span>
        <span className="shrink-0 text-right font-mono text-[11px] font-bold uppercase tracking-wider text-black">
          ★ {artist.avgRating.toFixed(1).replace(".", ",")}
          <span className="block text-black/65">{artist.reviewCount} reseñas</span>
        </span>
      </Link>
    </li>
  )
}

export function TopLive({ artists }: { artists: ArtistTopRated[] }) {
  if (artists.length === 0) return null
  return (
    <section aria-label="Lo que mejor suena en directo" className="border border-black bg-white p-4">
      <ShelfTitle>Lo que mejor suena en directo</ShelfTitle>
      <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-black/65">
        Según quienes han ido a verles
      </p>
      <ul>
        {artists.map((a) => (
          <TopRow key={a.artistId} artist={a} />
        ))}
      </ul>
      <Link
        href="/tendencias"
        className="mt-1 inline-flex min-h-11 items-center font-mono text-[11px] font-bold uppercase tracking-wider text-black underline underline-offset-4"
      >
        Ver rankings
      </Link>
    </section>
  )
}

export function SomeoneWasThere({ highlight }: { highlight: Pulse["review"] }) {
  if (!highlight) return null
  const { review, eventTitle, href, cta } = highlight
  return (
    <section aria-label="Alguien estuvo allí" className="bg-black p-5 text-white">
      <h2 className="font-mono text-[11px]! font-bold uppercase tracking-widest text-[#FF3B00]">Alguien estuvo allí</h2>
      <blockquote className="mt-3 line-clamp-6 break-words font-sans text-2xl font-black leading-tight">
        &ldquo;{review.comment!.trim()}&rdquo;
      </blockquote>
      <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-wider text-white/80">
        {review.authorName ?? "Fan GresK"} · {eventTitle}
      </p>
      <Link
        href={href}
        className="mt-4 inline-flex min-h-11 items-center border border-white px-4 font-mono text-xs font-bold uppercase tracking-widest"
      >
        {cta}
      </Link>
    </section>
  )
}

export function LivelyVenues({ venues }: { venues: VenueMostVisited[] }) {
  if (venues.length === 0) return null
  return (
    <section aria-label="Salas con vida">
      <ShelfTitle>Salas con vida</ShelfTitle>
      <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {venues.map((v) => (
          <div key={v.venueName} className="w-44 shrink-0 snap-start border border-black bg-white p-4">
            <p className="break-words font-sans text-base font-black uppercase leading-tight text-black">{v.venueName}</p>
            <p className="mt-2 font-mono text-[11px] font-bold uppercase tracking-wider text-black/65">
              {v.attendeeCount} asistentes · {v.eventCount} {v.eventCount === 1 ? "concierto" : "conciertos"}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
