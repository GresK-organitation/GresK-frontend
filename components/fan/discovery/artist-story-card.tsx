"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { photoUrl } from "@/lib/utils/image"
import { Heart, X, Play, Pause } from "lucide-react"
import { useArtistDetail } from "@/hooks/use-artist-detail"
import { artistBlurb, shortDate } from "@/lib/discovery/artist-blurb"
import { GENRE_LABELS, SIZE_TIER_LABELS } from "@/lib/api/discovery"
import type { DiscoveryArtistSummaryResponse, MusicGenre } from "@/lib/api/types/discovery"

export function spotifyArtistEmbed(url: string | null | undefined): string | null {
  const id = url?.match(/spotify\.com\/artist\/([a-zA-Z0-9]+)/)?.[1]
  return id ? `https://open.spotify.com/embed/artist/${id}?utm_source=generator` : null
}

// Sin foto, cada artista recibe un fondo propio (estable por nombre) para que el feed no sea una pared negra.
const TONES = ["bg-black", "bg-[#FF3B00]", "bg-[#2a2a2a]"]
export function toneFor(name: string): string {
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return TONES[h % TONES.length]
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
}

/**
 * Tarjeta-resumen de artista: foto a sangre, motivo de la recomendación, una frase de lo que
 * pasa con el artista (próximo/último concierto) y acciones de un toque sin salir del feed.
 * El detalle se pide cuando la tarjeta se acerca al viewport.
 */
export function ArtistStoryCard({
  artist,
  reason,
  saved,
  wanted,
  listening,
  onToggleListen,
  onToggleSave,
  onWant,
  onDismiss,
}: {
  artist: DiscoveryArtistSummaryResponse
  reason: string
  saved: boolean
  wanted: boolean
  listening: boolean
  onToggleListen: () => void
  onToggleSave: () => void
  onWant: () => void
  onDismiss: () => void
}) {
  const ref = useRef<HTMLElement>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true)
          io.disconnect()
        }
      },
      { rootMargin: "300px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const { detail, loading } = useArtistDetail(artist.artistId, near)
  const blurb = artistBlurb(artist, detail)
  const embed = spotifyArtistEmbed(detail?.spotifyUrl)
  const next = detail?.nextEvent
  const last = detail?.pastEvents?.find((e) => e.avgOverallRating != null)

  return (
    <article ref={ref} id={`artist-${artist.artistId}`} className="scroll-mt-20 border border-black bg-white">
      {/* Foto a sangre */}
      <div className={`relative h-[52dvh] min-h-80 max-h-[30rem] w-full overflow-hidden ${artist.imageAssetId ? "bg-black" : toneFor(artist.name)}`}>
        {artist.imageAssetId ? (
          <Image
            src={photoUrl(artist.imageAssetId, { w: 900 })!}
            alt={artist.name}
            fill sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover grayscale transition-[filter] duration-500 active:grayscale-0"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="select-none font-sans text-[9rem] font-black leading-none tracking-tighter text-black/15">
              {initials(artist.name)}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black via-black/40 to-transparent" />

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span className="bg-white px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
            {SIZE_TIER_LABELS[artist.sizeTier]}
          </span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="No me interesa"
            className="flex h-9 w-9 items-center justify-center bg-black/70 text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">[ {reason} ]</p>
          <h3 className="mt-1 font-sans text-[2rem]! font-black uppercase leading-[0.95] tracking-tight">
            {artist.name}
          </h3>
          <p className="mt-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white/70">
            {artist.origin}
            {artist.genres.length > 0 &&
              ` · ${artist.genres
                .slice(0, 2)
                .map((g) => GENRE_LABELS[g as MusicGenre] ?? g)
                .join(" / ")}`}
          </p>
        </div>
      </div>

      {/* Resumen */}
      <div className="space-y-3 p-4">
        <p className="font-sans text-sm font-medium leading-snug text-black">{loading && !detail ? "…" : blurb}</p>

        {(next || last) && (
          <dl className="grid gap-px border border-black bg-black font-mono text-[11px] font-bold uppercase tracking-wider">
            {next && (
              <div className="flex gap-2 bg-[#F4F1EA] px-3 py-2">
                <dt className="w-16 shrink-0 text-[#FF3B00]">Próximo</dt>
                <dd className="min-w-0 truncate">
                  {shortDate(next.eventDate)} · {next.venue}
                </dd>
              </div>
            )}
            {last && (
              <div className="flex gap-2 bg-white px-3 py-2">
                <dt className="w-16 shrink-0 text-black/50">Último</dt>
                <dd className="min-w-0 truncate">
                  {shortDate(last.eventDate)} · {last.avgOverallRating!.toFixed(1)}★ ({last.reviewCount})
                </dd>
              </div>
            )}
          </dl>
        )}

        {/* Acciones */}
        <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
          {embed ? (
            <button
              type="button"
              onClick={onToggleListen}
              aria-pressed={listening}
              className="inline-flex items-center justify-center gap-2 border-2 border-black bg-black px-3 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
            >
              {listening ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {listening ? "Cerrar" : "Escuchar"}
            </button>
          ) : (
            <Link
              href={`/descubre/${artist.artistId}`}
              className="inline-flex items-center justify-center border-2 border-black bg-black px-3 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
            >
              Ver ficha
            </Link>
          )}
          <button
            type="button"
            onClick={onWant}
            aria-pressed={wanted}
            className={`inline-flex items-center justify-center border-2 border-black px-3 py-3 font-mono text-xs font-bold uppercase tracking-widest transition-colors ${
              wanted ? "bg-[#FF3B00] text-black" : "bg-white text-black hover:bg-black hover:text-white"
            }`}
          >
            {wanted ? "Pedido ✓" : "+ Quiero verlo"}
          </button>
          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={saved}
            aria-label={saved ? "Quitar de guardados" : "Guardar"}
            className="flex w-12 items-center justify-center border-2 border-black bg-white transition-colors hover:bg-black hover:text-white"
          >
            <Heart className={`h-4 w-4 ${saved ? "fill-[#FF3B00] text-[#FF3B00]" : ""}`} />
          </button>
        </div>

        {listening && embed && (
          <iframe
            src={embed}
            title={`Escuchar a ${artist.name}`}
            width="100%"
            height="152"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="block border border-black"
          />
        )}

        {embed && (
          <Link
            href={`/descubre/${artist.artistId}`}
            className="block font-mono text-[11px] font-bold uppercase tracking-widest text-black hover:text-[#FF3B00]"
          >
            [ Ver ficha completa -&gt; ]
          </Link>
        )}
      </div>
    </article>
  )
}
