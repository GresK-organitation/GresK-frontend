"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Heart, Pause, Play } from "lucide-react"
import { spotifyArtistEmbed, toneFor } from "@/components/discovery/artist-story-card"
import { useArtistDetail } from "@/hooks/use-artist-detail"
import type { LoggedArtist } from "@/hooks/use-discovery-log"
import { shortDate } from "@/lib/discovery/artist-blurb"
import { photoUrl } from "@/lib/utils/image"

/** Lo que necesita una tarjeta del feed. */
export interface FeedItem {
  artistId: string
  name: string
  /** Datos que se apuntan en tu registro al escuchar, abrir o guardar. */
  artist: LoggedArtist
  /** Estilo y procedencia, en una línea. */
  subtitle: string
  /** Foto del artista o, si no tiene, cartel de su próximo evento. */
  image: string | null
  /** Cuándo y dónde se le puede ver. */
  live: string | null
  /** Por qué aparece en tu feed. */
  reason: string
  /** Referencias conocidas a las que suena. */
  soundsLike?: string[]
  /** `undefined` = no se sabe aún (se pide la ficha); `null` = no tiene. */
  spotifyUrl?: string | null
}

export function distanceLabel(meters: number): string {
  return meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1).replace(".", ",")} km`
}

export function liveLine(date: string, venue: string | null | undefined): string {
  return `Toca el ${shortDate(date)}${venue ? ` en ${venue}` : ""}`
}

/** Imagen a sangre o, sin ella, un póster tipográfico con las iniciales. */
export function Poster({ image, name, width, eager }: { image: string | null; name: string; width: number; eager?: boolean }) {
  const src = photoUrl(image, { w: width, ar: "4:5" })
  const [failed, setFailed] = useState(false)

  if (src && !failed) {
    return <Image src={src} alt="" fill loading={eager ? "eager" : undefined} className="object-cover grayscale" onError={() => setFailed(true)} />
  }
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()

  return (
    <span className={`absolute inset-0 flex items-center justify-center ${toneFor(name)}`} aria-hidden>
      <span
        className="select-none font-sans font-black leading-none tracking-tighter text-white/25"
        style={{ fontSize: width > 500 ? "9rem" : width > 200 ? "3.5rem" : "1.125rem" }}
      >
        {initials}
      </span>
    </span>
  )
}

/**
 * Tarjeta del feed: tocar la foto abre la ficha; guardar y escuchar van abajo, al alcance del pulgar.
 * El enlace de escucha solo viene en el detalle, así que se pide al acercarse a la pantalla.
 */
const SHAPES = {
  hero: "h-[calc(100dvh-13rem)] min-h-96 max-h-[40rem]",
  tall: "aspect-[4/5]",
  short: "aspect-[5/4]",
}

export function FeedCard({
  item,
  shape = "tall",
  saved,
  listening,
  onToggleListen,
  onToggleSave,
  onOpen,
}: {
  item: FeedItem
  shape?: keyof typeof SHAPES
  saved: boolean
  listening: boolean
  onToggleListen: (embed: string) => void
  onToggleSave: () => void
  onOpen: () => void
}) {
  const ref = useRef<HTMLElement>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setNear(true)
        io.disconnect()
      },
      { rootMargin: "300px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // La ficha solo hace falta si la lista no trae el enlace de escucha (guardados, backend anterior).
  const { detail } = useArtistDetail(item.artistId, near && item.spotifyUrl === undefined)
  const image = item.image ?? detail?.imageAssetId ?? null
  const embed = spotifyArtistEmbed(item.spotifyUrl ?? detail?.spotifyUrl)
  const bandcamp = detail?.bandcampUrl
  const live = item.live ?? (detail?.nextEvent ? liveLine(detail.nextEvent.eventDate, detail.nextEvent.venue) : null)

  const action = "pointer-events-auto flex h-14 w-14 shrink-0 items-center justify-center"

  return (
    <article ref={ref} className="border border-black bg-white">
      <div className={`relative w-full overflow-hidden bg-black ${SHAPES[shape]}`}>
        <Poster key={image} image={image} name={item.name} width={900} />
        <Link
          href={`/descubre/${item.artistId}`}
          onClick={onOpen}
          aria-label={`Ver la ficha de ${item.name}`}
          className="absolute inset-0 bg-linear-to-t from-black/95 via-black/35 to-transparent"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end gap-2 p-3 text-white">
          <div className="min-w-0 flex-1 p-1">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FF3B00]">{item.reason}</p>
            <h3
              className={`mt-1 break-words font-sans font-black uppercase leading-[0.95] tracking-tight ${
                shape === "hero" ? "text-4xl!" : "text-2xl!"
              }`}
            >
              {item.name}
            </h3>
            {item.subtitle && (
              <p className="mt-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white/80">{item.subtitle}</p>
            )}
            {!!item.soundsLike?.length && (
              <p className="mt-1 text-sm font-medium text-white/90">Suena a {item.soundsLike.join(" y ")}</p>
            )}
            {live && <p className="mt-1 font-mono text-[11px] font-bold uppercase tracking-wider">{live}</p>}
          </div>

          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={saved}
            aria-label={saved ? `Quitar ${item.name} de guardados` : `Guardar ${item.name}`}
            className={`${action} border border-white bg-black/60`}
          >
            <Heart className={`h-6 w-6 ${saved ? "fill-[#FF3B00] text-[#FF3B00]" : ""}`} />
          </button>
          {embed ? (
            <button
              type="button"
              onClick={() => onToggleListen(embed)}
              aria-pressed={listening}
              aria-label={listening ? `Cerrar el reproductor de ${item.name}` : `Escuchar a ${item.name}`}
              className={`${action} bg-[#FF3B00] text-black`}
            >
              {listening ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 fill-black" />}
            </button>
          ) : (
            bandcamp && (
              <a
                href={bandcamp}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onOpen}
                aria-label={`Escuchar a ${item.name} en Bandcamp`}
                className={`${action} bg-[#FF3B00] text-black`}
              >
                <Play className="h-6 w-6 fill-black" />
              </a>
            )
          )}
        </div>
      </div>
    </article>
  )
}
