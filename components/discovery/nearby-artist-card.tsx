"use client"

import { useEffect, useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import { Music2, Play, Pause } from "lucide-react"
import type { NearbyArtistResult } from "@/lib/api/discovery"
import { SIZE_TIER_LABELS } from "@/lib/api/discovery"

const PREVIEW_DURATION_MS = 30_000

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toFixed(1)} km`
}

function formatEventDate(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "short" })
}

function formatPrice(price: number | null): string | null {
  if (price == null) return null
  return `${price.toFixed(price % 1 === 0 ? 0 : 2)}€`
}

/** Tarjeta editorial: foto grande con bloque de título superpuesto. `selected` la resalta en naranja. */
export function NearbyArtistCard({
  item,
  isPlaying,
  onTogglePlay,
  selected = false,
  onSelect,
}: {
  item: NearbyArtistResult
  isPlaying: boolean
  onTogglePlay: () => void
  selected?: boolean
  onSelect?: () => void
}) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const { linkedTrack } = item
  const canPlay = linkedTrack.playable && !!linkedTrack.previewUrl

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    if (isPlaying) {
      audio.currentTime = 0
      audio.play().catch(() => {})
      const stopTimer = setTimeout(() => {
        audio.pause()
        audio.currentTime = 0
      }, PREVIEW_DURATION_MS)
      return () => clearTimeout(stopTimer)
    }

    audio.pause()
    audio.currentTime = 0
  }, [isPlaying])

  const price = formatPrice(item.price)

  return (
    <article
      onClick={onSelect}
      className={`group flex h-full flex-col border bg-white transition-colors ${
        selected ? "border-[#FF3B00] outline outline-2 -outline-offset-2 outline-[#FF3B00]" : "border-black"
      }`}
    >
      <div className="relative aspect-4/3 w-full overflow-hidden bg-black/5">
        {item.imageAssetId ? (
          <Image
            src={item.imageAssetId}
            alt={item.artistName}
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
            {SIZE_TIER_LABELS[item.sizeTier]}
          </span>
          <span className="bg-[#FF3B00] px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
            {formatDistance(item.distanceMeters)}
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-black px-3 py-2">
          <Link
            href={`/descubre/${item.artistId}`}
            className="block truncate font-sans text-base font-black uppercase leading-tight tracking-tight text-white hover:text-[#FF3B00]"
          >
            {item.artistName}
          </Link>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <Link
          href={`/events/${item.eventId}`}
          className="block truncate font-sans text-sm font-black uppercase tracking-tight text-black hover:text-[#FF3B00]"
        >
          {item.eventTitle}
        </Link>
        <p className="truncate font-mono text-[11px] font-bold uppercase tracking-widest text-black/50">
          {item.venueName} · {formatEventDate(item.eventDate)}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          {price ? <span className="font-mono text-sm font-bold text-black">{price}</span> : <span />}

          {canPlay ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onTogglePlay()
              }}
              className="inline-flex max-w-[11rem] items-center gap-1.5 border-2 border-black bg-black px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
            >
              {isPlaying ? <Pause className="h-3 w-3 shrink-0" /> : <Play className="h-3 w-3 shrink-0" />}
              <span className="truncate">{isPlaying ? "Sonando" : linkedTrack.trackTitle}</span>
            </button>
          ) : (
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/35">
              Sin preview
            </span>
          )}
        </div>

        {canPlay && <audio ref={audioRef} src={linkedTrack.previewUrl!} preload="none" onEnded={onTogglePlay} />}
      </div>
    </article>
  )
}
