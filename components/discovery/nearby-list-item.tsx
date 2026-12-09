"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Music2, Pause, Play } from "lucide-react"
import { SIZE_TIER_LABELS, type NearbyArtistResult } from "@/lib/api/discovery"

const PREVIEW_DURATION_MS = 30_000

function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" })
}

/** Fila compacta de "Cerca de ti": toda la fila abre el evento; el play es un atajo aparte. */
export function NearbyListItem({
  item,
  isPlaying,
  onTogglePlay,
  selected = false,
}: {
  item: NearbyArtistResult
  isPlaying: boolean
  onTogglePlay: () => void
  selected?: boolean
}) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [imgFailed, setImgFailed] = useState(false)
  const canPlay = item.linkedTrack.playable && !!item.linkedTrack.previewUrl

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (isPlaying) {
      audio.currentTime = 0
      audio.play().catch(() => {})
      const t = setTimeout(() => {
        audio.pause()
        audio.currentTime = 0
      }, PREVIEW_DURATION_MS)
      return () => clearTimeout(t)
    }
    audio.pause()
    audio.currentTime = 0
  }, [isPlaying])

  return (
    <div
      className={`flex items-stretch border bg-white ${
        selected ? "border-[#FF3B00] outline outline-2 -outline-offset-2 outline-[#FF3B00]" : "border-black"
      }`}
    >
      <Link
        href={`/events/${item.eventId}`}
        className="group flex min-w-0 flex-1 items-stretch transition-colors hover:bg-[#F4F1EA]"
      >
        <div className="relative w-20 shrink-0 overflow-hidden border-r border-black bg-black/5">
          {item.imageAssetId && !imgFailed ? (
            <Image
              src={item.imageAssetId}
              alt=""
              fill
              className="object-cover grayscale"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Music2 className="h-6 w-6 text-black/20" />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 p-3">
          <p className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest">
            <span className="bg-[#FF3B00] px-1.5 py-0.5 text-black">{formatDistance(item.distanceMeters)}</span>
            <span className="truncate text-black/50">{SIZE_TIER_LABELS[item.sizeTier]}</span>
          </p>
          <h3 className="mt-1 truncate font-sans text-sm! font-black uppercase leading-tight tracking-tight text-black">
            {item.artistName}
          </h3>
          <p className="truncate font-mono text-[11px] font-bold uppercase tracking-widest text-black/50">
            {formatDate(item.eventDate)} · {item.venueName}
          </p>
          {item.price != null && (
            <p className="font-mono text-xs font-bold text-black">
              {item.price.toFixed(item.price % 1 === 0 ? 0 : 2)}€
            </p>
          )}
        </div>
      </Link>

      {canPlay && (
        <>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pausar preview" : `Escuchar ${item.linkedTrack.trackTitle}`}
            className="flex w-12 shrink-0 items-center justify-center border-l border-black bg-black text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <audio ref={audioRef} src={item.linkedTrack.previewUrl!} preload="none" onEnded={onTogglePlay} />
        </>
      )}
    </div>
  )
}
