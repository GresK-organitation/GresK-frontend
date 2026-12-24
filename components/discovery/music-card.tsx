"use client"

import Image from "next/image"
import { Music2, ExternalLink, X } from "lucide-react"
import type { DashboardMusic } from "@/lib/api/user"

// ── Helpers ───────────────────────────────────────────────────────────────────

export const LABEL_PHRASE: Record<string, string> = {
  // Nivel 1 — artistas GresK (label asignado en BD por cada artista)
  PLAYING_THIS_WEEK:   "Artista que podrás escuchar esta semana",
  NEW_RELEASE:         "Acaba de lanzar algo nuevo",
  TRENDING_THIS_WEEK:  "Está arrasando ahora mismo",
  NUEVO_ARTISTA:       "Nuevo talento que deberías conocer",
  // Nivel 2 — géneros del usuario
  ACORDE_A_TUS_GUSTOS: "Hecha para tus oídos",
  // Nivel 3 — categorías underground
  ESCENA_UNDERGROUND:  "Del underground que deberías conocer",
}
export const FALLBACK_PHRASE = "Música acorde a tus gustos"

function getSpotifyTrackId(url: string): string | null {
  const match = url.match(/spotify\.com\/track\/([a-zA-Z0-9]+)/)
  return match?.[1] ?? null
}

function buildEmbedUrl(spotifyUrl: string): string | null {
  const id = getSpotifyTrackId(spotifyUrl)
  if (!id) return null
  return `https://open.spotify.com/embed/track/${id}?utm_source=generator`
}

// ── Music Card ────────────────────────────────────────────────────────────────

export function MusicCard({
  track,
  phrase,
  isActive,
  onClick,
  fluid = false,
}: {
  track: DashboardMusic
  phrase: string
  isActive: boolean
  onClick: () => void
  /** Ocupa toda la celda de una rejilla en vez del ancho fijo del carrusel. */
  fluid?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={`group overflow-hidden border bg-black text-left transition-colors ${
        fluid ? "h-full w-full" : "w-[240px] shrink-0 sm:w-auto"
      } ${
        isActive ? "border-[#FF3B00]" : "border-white/30 hover:border-white"
      }`}
    >
      {/* Banner superior — frase contextual */}
      <div className="bg-[#FF3B00] px-4 py-2.5">
        <p className="truncate font-mono text-[10px] font-bold uppercase tracking-widest text-black">
          {phrase}
        </p>
      </div>

      {/* Imagen */}
      <div className="relative h-48 w-full overflow-hidden bg-gray-100">
        {track.imageUrl ? (
          <Image
            src={track.imageUrl}
            alt={track.trackName}
            fill
            className="object-cover grayscale transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Music2 className="h-12 w-12 text-gray-300" />
          </div>
        )}
        {/* Overlay degradado inferior */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

        {/* Badge GresK */}
        {track.isGresKArtist && (
          <span className="absolute left-3 top-3 bg-white px-2 py-1 font-mono text-[10px] font-black uppercase tracking-widest text-black">
            GresK
          </span>
        )}

        {/* Género abajo en la imagen */}
        <span className="absolute bottom-3 right-3 bg-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
          {track.genre.replace(/_/g, " ")}
        </span>

        {/* Indicador activo */}
        {isActive && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <span className="bg-white px-3 py-1 font-mono text-[10px] font-black uppercase tracking-widest text-black">
              Sonando ▶
            </span>
          </div>
        )}
      </div>

      {/* Canción + artista */}
      <div className="p-4">
        <p className="truncate font-sans text-base font-black uppercase leading-tight tracking-tight text-white">{track.trackName}</p>
        <p className="mt-0.5 truncate font-mono text-xs font-bold uppercase tracking-widest text-white/50">{track.artistName}</p>
      </div>
    </button>
  )
}

// ── Sticky Player ─────────────────────────────────────────────────────────────

export function StickyPlayer({
  track,
  visible,
  onClose,
}: {
  track: DashboardMusic
  visible: boolean
  onClose: () => void
}) {
  const embedUrl = buildEmbedUrl(track.spotifyUrl)

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-50 border-t-2 border-black bg-[#F4F1EA] transition-transform duration-300 ease-out ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-2">

        {/* Título + artista — oculto en móvil para dar espacio al iframe */}
        <div className="hidden min-w-0 sm:block" style={{ width: 160 }}>
          <p className="truncate font-sans text-sm font-black uppercase text-black">{track.trackName}</p>
          <p className="truncate font-mono text-xs text-black/50">{track.artistName}</p>
        </div>

        {/* Iframe Spotify — ancho flexible, altura fija 80px */}
        <div className="flex-1 overflow-hidden">
          {embedUrl ? (
            <iframe
              key={embedUrl}
              src={embedUrl}
              width="100%"
              height="80"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              style={{ display: "block" }}
            />
          ) : (
            <a
              href={track.spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-20 w-full items-center justify-center gap-2 border border-black bg-white font-mono text-xs font-bold uppercase text-black hover:bg-black hover:text-white"
            >
              <ExternalLink className="h-4 w-4" />
              Escuchar en Spotify
            </a>
          )}
        </div>

        {/* Acciones */}
        <div className="flex shrink-0 items-center gap-1">
          <a
            href={track.spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Abrir en Spotify"
            className="p-2 text-black/50 transition-colors hover:text-[#FF3B00]"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
          <button
            onClick={onClose}
            aria-label="Cerrar reproductor"
            className="p-2 text-black/50 transition-colors hover:text-[#FF3B00]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
