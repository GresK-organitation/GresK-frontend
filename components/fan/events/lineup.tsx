"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Poster } from "@/components/fan/explora/feed-card"
import { spotifyArtistEmbed } from "@/components/fan/discovery/artist-story-card"
import { useArtistDetail } from "@/hooks/use-artist-detail"
import { usePlayer } from "@/lib/player-context"
import { getEventReviews } from "@/lib/api/review"
import type { ReviewResponse } from "@/lib/api/types/review"
import type { ArtistPastEvent } from "@/lib/api/types/discovery"
import type { ArtistSummary } from "@/lib/api/types/event"
import { decimal, sortReviews } from "@/lib/events/sheet"
import { SHEET_LINK, SheetSection } from "./shared"

export function Lineup({ artists, isLoggedIn }: { artists: ArtistSummary[]; isLoggedIn: boolean }) {
  return (
    <SheetSection title="Quién toca">
      <ul className="flex flex-col gap-2.5">
        {artists.map((a, i) => (
          <ArtistRow key={a.id} artist={a} isLoggedIn={isLoggedIn} role={artists.length < 2 ? null : i === 0 ? "Cabeza de cartel" : "También toca"} />
        ))}
      </ul>
    </SheetSection>
  )
}

function ArtistRow({ artist, role, isLoggedIn }: { artist: ArtistSummary; role: string | null; isLoggedIn: boolean }) {
  const { detail } = useArtistDetail(artist.id, isLoggedIn)
  const player = usePlayer()
  const embed = spotifyArtistEmbed(detail?.spotifyUrl)
  const playing = player.current?.artistId === artist.id
  const rating = detail?.ratingBreakdown

  return (
    <li className="flex items-center gap-3 border border-black bg-white p-3">
      <Link href={`/descubre/${artist.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
        <span className="relative h-14 w-14 shrink-0 overflow-hidden bg-black">
          <Poster image={artist.imageUrl} name={artist.name} width={160} />
        </span>
        <span className="min-w-0">
          <span className="block break-words font-sans text-lg font-black uppercase leading-[1.1] group-hover:text-[#c42e00]">{artist.name}</span>
          {role && <span className="mt-1 block font-sans text-[13px] text-black/65">{role}</span>}
          {detail && (
            <span className="mt-1 block font-sans text-[13px]">
              {rating && rating.reviewCount > 0 ? (
                <><strong>{decimal(rating.avgOverall)}</strong> en directo, {rating.reviewCount} {rating.reviewCount === 1 ? "reseña" : "reseñas"}</>
              ) : (
                "Aún sin reseñas en GresK"
              )}
            </span>
          )}
        </span>
      </Link>
      {embed && (
        <button
          type="button"
          onClick={() => player.toggle({ artistId: artist.id, name: artist.name, embed })}
          aria-pressed={playing}
          aria-label={playing ? `Parar a ${artist.name}` : `Escuchar a ${artist.name}`}
          className={`min-h-11 shrink-0 border-2 border-black px-2.5 font-mono text-[11px] font-bold uppercase tracking-wider ${
            playing ? "bg-black text-white" : "bg-white text-black hover:bg-black hover:text-white"
          }`}
        >
          {playing ? "Parar" : "Escuchar"}
        </button>
      )}
    </li>
  )
}

/** Lo que se dijo del artista en un concierto anterior. Sin reseñas con texto, no se pinta. */
export function LiveProof({ artist, isLoggedIn }: { artist: ArtistSummary; isLoggedIn: boolean }) {
  const { detail } = useArtistDetail(artist.id, isLoggedIn)
  const [quote, setQuote] = useState<{ review: ReviewResponse; from: ArtistPastEvent } | null>(null)

  useEffect(() => {
    const from = detail?.pastEvents?.find((e) => e.reviewCount > 0)
    if (!from || !isLoggedIn) return
    let cancelled = false
    getEventReviews(from.eventId)
      .then((rows) => {
        const review = sortReviews(rows.filter((r) => r.comment?.trim() && r.overallRating >= 3), new Set())[0]
        if (review && !cancelled) setQuote({ review, from })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [detail, isLoggedIn])

  if (!quote) return null
  const total = detail?.ratingBreakdown?.reviewCount ?? quote.from.reviewCount
  return (
    <SheetSection title={`Así es ${artist.name} en directo`}>
      <figure className="flex flex-col gap-3 border border-black bg-white p-4">
        <blockquote className="font-sans text-lg font-bold leading-snug">“{quote.review.comment}”</blockquote>
        <figcaption className="font-sans text-sm text-black/65">
          {quote.review.authorName ?? "Fan GresK"}, en {quote.from.title}
        </figcaption>
      </figure>
      <Link href={`/descubre/${artist.id}`} className={SHEET_LINK}>
        {total === 1 ? "Ver la ficha del artista" : `Ver su nota con ${total} reseñas`} -&gt;
      </Link>
    </SheetSection>
  )
}
