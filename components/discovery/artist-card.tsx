"use client"

import Image from "next/image"
import Link from "next/link"
import { photoUrl } from "@/lib/utils/image"
import { Music2 } from "lucide-react"
import type { DiscoveryArtistSummaryResponse } from "@/lib/api/discovery"
import { GENRE_LABELS, SIZE_TIER_LABELS, type MusicGenre } from "@/lib/api/discovery"

function genreLabel(g: string): string {
  return GENRE_LABELS[g as MusicGenre] ?? g
}

function formatEventDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" })
}

/**
 * Tarjeta editorial de artista. Pensada para vivir en una rejilla `gap-px` sobre fondo negro
 * (las divisiones de 1px son el propio fondo), por eso no lleva borde propio.
 * `featured` ocupa más espacio y es el "héroe" de la rejilla.
 */
export function ArtistCard({
  artist,
  featured = false,
  reason,
}: {
  artist: DiscoveryArtistSummaryResponse
  featured?: boolean
  /** Motivo de la recomendación, p. ej. "POR TU GÉNERO: TECHNO". */
  reason?: string
}) {
  return (
    <Link
      href={`/descubre/${artist.artistId}`}
      className={`group flex h-full flex-col bg-white transition-colors hover:bg-[#F4F1EA] ${featured ? "sm:col-span-2" : ""}`}
    >
      <div className={`relative w-full overflow-hidden bg-black/5 ${featured ? "aspect-16/10" : "aspect-4/3"}`}>
        {artist.imageAssetId ? (
          <Image
            src={photoUrl(artist.imageAssetId, { w: 600 })!}
            alt={artist.name}
            fill
            className="object-cover grayscale transition-[filter] duration-500 group-hover:grayscale-0"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Music2 className="h-8 w-8 text-black/20" />
          </div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2">
          <span className="bg-white px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
            {SIZE_TIER_LABELS[artist.sizeTier]}
          </span>
          <span className="bg-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
            SCORE {artist.greskScore.toFixed(1)}
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-black px-3 py-2">
          <h3
            className={`truncate font-sans font-black uppercase leading-tight tracking-tight text-white ${
              featured ? "text-2xl!" : "text-base!"
            }`}
          >
            {artist.name}
          </h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        {reason && (
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">[ {reason} ]</p>
        )}
        <p className="truncate font-mono text-[11px] font-bold uppercase tracking-widest text-black/50">
          {artist.origin}
          {artist.avgRating > 0 ? ` · ★ ${artist.avgRating.toFixed(1)}` : ""}
        </p>

        <div className="flex flex-wrap items-center gap-1">
          {artist.genres.slice(0, 3).map((g) => (
            <span
              key={g}
              className="border border-black px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-black"
            >
              {genreLabel(g)}
            </span>
          ))}
          {artist.genres.length > 3 && (
            <span className="font-mono text-[10px] font-bold text-black/40">+{artist.genres.length - 3}</span>
          )}
        </div>

        {artist.greskDemandCount > 0 && (
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
            {artist.greskDemandCount} quieren verlo
          </p>
        )}

        {artist.hasUpcomingEvents && artist.nextEventDate && (
          <p className="mt-auto font-mono text-[10px] font-bold uppercase tracking-widest text-black">
            -&gt; {artist.nextEventCity ?? "—"} · {formatEventDate(artist.nextEventDate)}
          </p>
        )}
      </div>
    </Link>
  )
}
