"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { photoUrl } from "@/lib/utils/image"
import { X } from "lucide-react"
import { useArtistDetail } from "@/hooks/use-artist-detail"
import { artistBlurb, artistReason } from "@/lib/discovery/artist-blurb"
import { toneFor } from "@/components/discovery/artist-story-card"
import { GENRE_LABELS, type DiscoveryArtistSummaryResponse, type MusicGenre } from "@/lib/api/discovery"

const SEEN_KEY = "gresk_explora_seen"
const STORY_MS = 6000

export function loadSeen(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]") as string[])
  } catch {
    return new Set()
  }
}

function saveSeen(seen: Set<string>) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-200)))
  } catch {
    // almacenamiento no disponible: el estado "visto" dura solo la sesión
  }
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
}

/** Fila de "historias": un cuadrado por artista; borde naranja si aún no lo has visto. */
export function StoryRail({
  artists,
  favoriteGenres,
}: {
  artists: DiscoveryArtistSummaryResponse[]
  favoriteGenres: string[]
}) {
  const [seen, setSeen] = useState<Set<string>>(new Set())
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  // Se lee tras montar para que el HTML del servidor y el del cliente coincidan.
  useEffect(() => setSeen(loadSeen()), [])

  const markSeen = useCallback((id: string) => {
    setSeen((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev).add(id)
      saveSeen(next)
      return next
    })
  }, [])

  if (artists.length === 0) return null
  const unseen = artists.filter((a) => !seen.has(a.artistId)).length

  return (
    <div className="mb-6">
      <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
        {unseen > 0 ? `[ ${unseen} ${unseen === 1 ? "nuevo" : "nuevos"} para ti hoy ]` : "[ Estás al día ]"}
      </p>
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden">
        {artists.map((a, i) => {
          const isSeen = seen.has(a.artistId)
          return (
            <button
              key={a.artistId}
              type="button"
              onClick={() => setOpenIndex(i)}
              className="w-[4.5rem] shrink-0 text-left"
              aria-label={`Ver historia de ${a.name}`}
            >
              <span
                className={`relative block h-[4.5rem] w-[4.5rem] overflow-hidden border-2 ${a.imageAssetId ? "bg-black" : toneFor(a.name)} ${
                  isSeen ? "border-black/25" : "border-[#FF3B00]"
                }`}
              >
                {a.imageAssetId ? (
                  <Image src={photoUrl(a.imageAssetId, { w: 200 })!} alt="" fill className="object-cover grayscale" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center font-sans text-xl font-black text-white">
                    {initials(a.name)}
                  </span>
                )}
              </span>
              <span className="mt-1 block truncate font-mono text-[10px] font-bold uppercase tracking-wider text-black">
                {a.name}
              </span>
            </button>
          )
        })}
      </div>

      {openIndex !== null && (
        <StoryViewer
          artists={artists}
          startIndex={openIndex}
          favoriteGenres={favoriteGenres}
          onSeen={markSeen}
          onClose={() => setOpenIndex(null)}
        />
      )}
    </div>
  )
}

function StoryViewer({
  artists,
  startIndex,
  favoriteGenres,
  onSeen,
  onClose,
}: {
  artists: DiscoveryArtistSummaryResponse[]
  startIndex: number
  favoriteGenres: string[]
  onSeen: (id: string) => void
  onClose: () => void
}) {
  const [index, setIndex] = useState(startIndex)
  const [progress, setProgress] = useState(0)
  const pausedRef = useRef(false)
  const downAt = useRef(0)

  const artist = artists[index]
  const { detail } = useArtistDetail(artist.artistId, true)

  const go = useCallback(
    (delta: number) => {
      const target = index + delta
      if (target < 0) return setProgress(0)
      if (target >= artists.length) return onClose()
      setIndex(target)
      setProgress(0)
    },
    [index, artists.length, onClose],
  )

  useEffect(() => {
    onSeen(artist.artistId)
  }, [artist.artistId, onSeen])

  // Sin animación de avance si el usuario prefiere menos movimiento: avanza solo al tocar.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = setInterval(() => {
      if (pausedRef.current) return
      setProgress((p) => Math.min(1, p + 50 / STORY_MS))
    }, 50)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (progress >= 1) go(1)
  }, [progress, go])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
      if (e.key === "ArrowRight") go(1)
      if (e.key === "ArrowLeft") go(-1)
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [go, onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Historia de ${artist.name}`}
      className="fixed inset-0 z-[70] flex flex-col bg-black text-white"
    >
      <div className="absolute inset-0 select-none">
        {artist.imageAssetId ? (
          <Image src={photoUrl(artist.imageAssetId, { w: 1000 })!} alt="" fill priority className="object-cover grayscale" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="font-sans text-[14rem] font-black leading-none tracking-tighter text-white/10">
              {initials(artist.name)}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black via-black/50 to-black/30" />
      </div>

      {/* Zona táctil: izquierda = anterior, derecha = siguiente, mantener = pausa */}
      <div
        className="absolute inset-0"
        onPointerDown={() => {
          pausedRef.current = true
          downAt.current = Date.now()
        }}
        onPointerUp={(e) => {
          pausedRef.current = false
          if (Date.now() - downAt.current > 250) return
          const rect = e.currentTarget.getBoundingClientRect()
          go(e.clientX - rect.left < rect.width * 0.35 ? -1 : 1)
        }}
        onPointerLeave={() => {
          pausedRef.current = false
        }}
      />

      <div className="pointer-events-none relative flex gap-1 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        {artists.map((a, i) => (
          <span key={a.artistId} className="h-0.5 flex-1 bg-white/30">
            <span
              className="block h-full bg-white"
              style={{ width: i < index ? "100%" : i === index ? `${progress * 100}%` : "0%" }}
            />
          </span>
        ))}
      </div>

      <div className="pointer-events-none relative flex items-center justify-between px-4">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">
          [ {artistReason(artist, favoriteGenres)} ]
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="pointer-events-auto flex h-10 w-10 items-center justify-center bg-black/70 hover:bg-[#FF3B00] hover:text-black"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="pointer-events-none relative mt-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <h2 className="font-sans text-5xl! font-black uppercase leading-[0.9] tracking-tight">{artist.name}</h2>
        <p className="mt-3 font-mono text-xs font-bold uppercase tracking-widest text-white/70">
          {artist.origin}
          {artist.genres.length > 0 &&
            ` · ${artist.genres
              .slice(0, 3)
              .map((g) => GENRE_LABELS[g as MusicGenre] ?? g)
              .join(" / ")}`}
        </p>
        <p className="mt-4 max-w-md font-sans text-lg font-medium leading-snug">{artistBlurb(artist, detail)}</p>
        <Link
          href={`/descubre/${artist.artistId}`}
          className="pointer-events-auto mt-5 inline-flex items-center justify-center border-2 border-white bg-white px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:border-[#FF3B00] hover:bg-[#FF3B00]"
        >
          [ VER FICHA -&gt; ]
        </Link>
      </div>
    </div>
  )
}
