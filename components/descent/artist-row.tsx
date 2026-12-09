"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { photoUrl } from "@/lib/utils/image"
import { Heart, Play, Pause, Plus, Check } from "lucide-react"
import { EarlyStamp } from "@/components/descent/early-stamp"
import { spotifyArtistEmbed, toneFor } from "@/components/discovery/artist-story-card"
import { useArtistDetail } from "@/hooks/use-artist-detail"
import type { DiscoverySource } from "@/hooks/use-discovery-log"
import { artistBlurb, shortDate } from "@/lib/discovery/artist-blurb"
import {
  GENRE_LABELS,
  type DiscoveryArtistSummaryResponse,
  type MusicGenre,
} from "@/lib/api/discovery"

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
}

/** Fila de artista del Descenso: compacta; al tocarla se despliega con resumen y acciones. */
export function ArtistRow({
  artist,
  sources,
  stamp,
  listening,
  onToggleListen,
  onDiscover,
  onWant,
  onUnsave,
}: {
  artist: DiscoveryArtistSummaryResponse
  sources: DiscoverySource[]
  stamp: boolean
  listening: boolean
  onToggleListen: () => void
  onDiscover: (source: DiscoverySource) => void
  onWant: () => void
  onUnsave: () => void
}) {
  const [open, setOpen] = useState(false)
  const { detail, loading } = useArtistDetail(artist.artistId, open)
  const embed = spotifyArtistEmbed(detail?.spotifyUrl)
  const saved = sources.includes("save")
  const wanted = sources.includes("want")
  const next = detail?.nextEvent
  const last = detail?.pastEvents?.find((e) => e.avgOverallRating != null)
  const genres = artist.genres
    .slice(0, 2)
    .map((g) => GENRE_LABELS[g as MusicGenre] ?? g)
    .join(" / ")

  const btn =
    "inline-flex min-h-11 items-center justify-center gap-1.5 border-2 px-3 font-mono text-xs font-bold uppercase tracking-widest transition-colors"

  return (
    <li className="border" style={{ background: "var(--d-card)", borderColor: "var(--d-line)", color: "var(--d-fg)" }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-16 w-full items-center gap-3 p-3 text-left"
      >
        <span
          className={`relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden ${
            artist.imageAssetId ? "bg-black" : toneFor(artist.name)
          }`}
        >
          {artist.imageAssetId ? (
            <Image src={photoUrl(artist.imageAssetId, { w: 200 })!} alt="" fill className="object-cover grayscale" />
          ) : (
            <span className="font-sans text-xl font-black text-white">{initials(artist.name)}</span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-sans text-lg font-black uppercase leading-tight tracking-tight">
            {artist.name}
          </span>
          <span
            className="mt-0.5 block truncate font-mono text-[11px] font-bold uppercase tracking-wider"
            style={{ color: "var(--d-muted)" }}
          >
            {artist.origin}
            {genres && ` · ${genres}`}
          </span>
        </span>
        {stamp && <EarlyStamp small />}
        {sources.length > 0 && !stamp && (
          <Check className="h-4 w-4 shrink-0 text-[#FF3B00]" aria-label="Descubierto" />
        )}
        <span aria-hidden className="font-mono text-lg font-black">
          {open ? "−" : "+"}
        </span>
      </button>

      {open && (
        <div className="space-y-3 border-t p-3" style={{ borderColor: "var(--d-line)" }}>
          <p className="font-sans text-sm font-medium leading-snug">
            {loading && !detail ? "…" : artistBlurb(artist, detail)}
          </p>

          {(next || last) && (
            <dl className="space-y-1 font-mono text-[11px] font-bold uppercase tracking-wider">
              {next && (
                <div className="flex gap-2">
                  <dt className="w-16 shrink-0 text-[#FF3B00]">Próximo</dt>
                  <dd className="min-w-0 truncate">
                    {shortDate(next.eventDate)} · {next.venue}
                  </dd>
                </div>
              )}
              {last && (
                <div className="flex gap-2">
                  <dt className="w-16 shrink-0" style={{ color: "var(--d-muted)" }}>
                    Último
                  </dt>
                  <dd className="min-w-0 truncate">
                    {shortDate(last.eventDate)} · {last.avgOverallRating!.toFixed(1)}★ ({last.reviewCount})
                  </dd>
                </div>
              )}
            </dl>
          )}

          <div className="grid grid-cols-2 gap-2">
            {embed ? (
              <button
                type="button"
                onClick={() => {
                  onToggleListen()
                  if (!listening) onDiscover("listen")
                }}
                aria-pressed={listening}
                className={`${btn} border-[#FF3B00] bg-[#FF3B00] text-black hover:opacity-90`}
              >
                {listening ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {listening ? "Cerrar" : "Escuchar"}
              </button>
            ) : (
              <Link
                href={`/descubre/${artist.artistId}`}
                onClick={() => onDiscover("ficha")}
                className={`${btn} border-[#FF3B00] bg-[#FF3B00] text-black hover:opacity-90`}
              >
                Ver ficha
              </Link>
            )}
            <button
              type="button"
              onClick={onWant}
              aria-pressed={wanted}
              className={`${btn} ${wanted ? "border-[#FF3B00] text-[#FF3B00]" : ""}`}
              style={wanted ? undefined : { borderColor: "var(--d-fg)" }}
            >
              {wanted ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {wanted ? "Pedido" : "Lo pido"}
            </button>
            <button
              type="button"
              onClick={() => (saved ? onUnsave() : onDiscover("save"))}
              aria-pressed={saved}
              className={`${btn}`}
              style={{ borderColor: "var(--d-fg)" }}
            >
              <Heart className={`h-3.5 w-3.5 ${saved ? "fill-[#FF3B00] text-[#FF3B00]" : ""}`} />
              {saved ? "Guardado" : "Guardar"}
            </button>
            {embed && (
              <Link
                href={`/descubre/${artist.artistId}`}
                onClick={() => onDiscover("ficha")}
                className={btn}
                style={{ borderColor: "var(--d-fg)" }}
              >
                Ficha
              </Link>
            )}
          </div>

          {listening && embed && (
            <iframe
              src={embed}
              title={`Escuchar a ${artist.name}`}
              width="100%"
              height="152"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="block border"
              style={{ borderColor: "var(--d-line)" }}
            />
          )}
        </div>
      )}
    </li>
  )
}
