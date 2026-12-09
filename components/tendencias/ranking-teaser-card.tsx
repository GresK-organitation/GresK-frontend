"use client"

import { useEffect, useState } from "react"
import type { ReactNode } from "react"
import Link from "next/link"
import { EditorialPhoto } from "@/components/ui/editorial-photo"
import { usePhotoRef, type PhotoKind } from "@/lib/feed-photos"
import { photoUrl } from "@/lib/utils/image"
import {
  getMostReviewedArtists,
  getTopRatedArtists,
  getMostVisitedVenues,
  getTrendingGenres,
  getMostDiscussedEvents,
  getHighestSellThroughEvents,
} from "@/lib/api/tendencias"

// ── Helpers de fecha (mismo patrón que tendencias-view.tsx) ──────────────────

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 3600000).toISOString().slice(0, 10)
}

function toIsoStart(date: string): string {
  return `${date}T00:00:00Z`
}

function toIsoEnd(date: string): string {
  return `${date}T23:59:59Z`
}

/** Ventana de los rankings con fecha (los "mejor valorados" son históricos). */
export const RANKING_WINDOW_DAYS = 365

export type RankingId =
  | "artists-most-reviewed"
  | "artists-top-rated"
  | "venues-most-visited"
  | "genres-trending"
  | "events-most-discussed"
  | "events-highest-sell-through"

export const RANKINGS: { id: RankingId; label: string }[] = [
  { id: "artists-most-reviewed", label: "Artistas más reseñados" },
  { id: "artists-top-rated", label: "Artistas mejor valorados" },
  { id: "venues-most-visited", label: "Salas más visitadas" },
  { id: "genres-trending", label: "Géneros en tendencia" },
  { id: "events-most-discussed", label: "Eventos más comentados" },
  { id: "events-highest-sell-through", label: "Mejor sell-through" },
]

export interface RankingRow {
  label: string
  value: string
  /** Ficha de detalle; null si ese tipo de dato no tiene página propia (salas, géneros). */
  href: string | null
  /** De dónde sacar la foto (artistas y eventos); salas y géneros no tienen. */
  photoRef?: { kind: PhotoKind; id: string }
}

// Solo desarrollo: datos de relleno cuando el backend devuelve vacío (los datos
// semilla envejecen y caen fuera de la ventana). En producción nunca se usan.
const USE_DEV_FALLBACK = process.env.NODE_ENV !== "production"

const DEV_FALLBACK_ROWS: Record<RankingId, RankingRow[]> = {
  "artists-most-reviewed": [
    { label: "Synth Wave Project", value: "42 reseñas", href: null },
    { label: "Indie Echoes", value: "31 reseñas", href: null },
    { label: "Los Planetas", value: "27 reseñas", href: null },
  ],
  "artists-top-rated": [
    { label: "Rosalía", value: "4.9 ★ (58)", href: null },
    { label: "Synth Wave Project", value: "4.8 ★ (42)", href: null },
    { label: "C. Tangana", value: "4.7 ★ (36)", href: null },
  ],
  "venues-most-visited": [
    { label: "Sala Apolo", value: "1840 asistentes", href: null },
    { label: "WiZink Center", value: "1520 asistentes", href: null },
    { label: "Razzmatazz", value: "1310 asistentes", href: null },
  ],
  "genres-trending": [
    { label: "Techno", value: "+64%", href: null },
    { label: "Indie", value: "+38%", href: null },
    { label: "Flamenco", value: "+21%", href: null },
  ],
  "events-most-discussed": [
    { label: "Synthwave Night Vol. 1", value: "42 reseñas", href: null },
    { label: "Indie Rock Live Showcase", value: "29 reseñas", href: null },
    { label: "Techno Underground Session", value: "24 reseñas", href: null },
  ],
  "events-highest-sell-through": [
    { label: "Indie Rock Live Showcase", value: "94% vendido", href: null },
    { label: "Acoustic Pop & Soul Night", value: "93% vendido", href: null },
    { label: "Synthwave Night Vol. 1", value: "87% vendido", href: null },
  ],
}

export interface RankingQuery {
  limit?: number
  /** Ventana en días (los "mejor valorados" son históricos y la ignoran). */
  days?: number
  /** Mínimo de reseñas para "mejor valorados". */
  minReviews?: number
}

export async function fetchRanking(id: RankingId, query: RankingQuery = {}): Promise<RankingRow[]> {
  const { limit = 3, days = RANKING_WINDOW_DAYS, minReviews = 3 } = query
  const from = toIsoStart(daysAgo(days))
  const to = toIsoEnd(daysAgo(0))

  switch (id) {
    case "artists-most-reviewed": {
      const data = await getMostReviewedArtists({ from, to, limit })
      return data.map((a) => ({ label: a.artistName, value: `${a.reviewCount} reseñas`, href: `/descubre/${a.artistId}`, photoRef: { kind: "artist" as const, id: a.artistId } }))
    }
    case "artists-top-rated": {
      const data = await getTopRatedArtists({ minReviews, limit })
      return data.map((a) => ({
        label: a.artistName,
        value: `${a.avgRating.toFixed(1)} ★ (${a.reviewCount})`,
        href: `/descubre/${a.artistId}`,
        photoRef: { kind: "artist" as const, id: a.artistId },
      }))
    }
    case "venues-most-visited": {
      const data = await getMostVisitedVenues({ from, to, limit })
      return data.map((v) => ({ label: v.venueName, value: `${v.attendeeCount} asistentes`, href: null }))
    }
    case "genres-trending": {
      const fromD = new Date(from)
      const toD = new Date(to)
      const lengthMs = toD.getTime() - fromD.getTime()
      const previousTo = new Date(fromD.getTime() - 1000).toISOString()
      const previousFrom = new Date(fromD.getTime() - 1000 - lengthMs).toISOString()
      const data = await getTrendingGenres({ currentFrom: from, currentTo: to, previousFrom, previousTo, limit })
      return data.map((g) => ({
        label: g.genre,
        value: `${g.growthPercent > 0 ? "+" : ""}${g.growthPercent}%`,
        href: null,
      }))
    }
    case "events-most-discussed": {
      const data = await getMostDiscussedEvents({ from, to, limit })
      return data.map((e) => ({ label: e.eventTitle, value: `${e.reviewCount} reseñas`, href: `/events/${e.eventId}`, photoRef: { kind: "event" as const, id: e.eventId } }))
    }
    case "events-highest-sell-through": {
      const data = await getHighestSellThroughEvents({ from, to, limit })
      return data.map((e) => ({
        label: e.eventTitle,
        value: `${Math.round(e.sellThroughPercent)}% vendido`,
        href: `/events/${e.eventId}`,
        photoRef: { kind: "event" as const, id: e.eventId },
      }))
    }
  }
}

function useRankingRows(id: RankingId, query: RankingQuery = {}, fallback = true) {
  const [rows, setRows] = useState<RankingRow[] | null>(null)
  const [error, setError] = useState(false)
  const [isDemo, setIsDemo] = useState(false)
  const { limit, days, minReviews } = query

  useEffect(() => {
    let cancelled = false
    setRows(null)
    setError(false)
    setIsDemo(false)
    fetchRanking(id, { limit, days, minReviews })
      .then((data) => {
        if (cancelled) return
        if (data.length === 0 && fallback && USE_DEV_FALLBACK) {
          setRows(DEV_FALLBACK_ROWS[id])
          setIsDemo(true)
        } else {
          setRows(data)
        }
      })
      .catch(() => {
        if (cancelled) return
        if (fallback && USE_DEV_FALLBACK) {
          setRows(DEV_FALLBACK_ROWS[id])
          setIsDemo(true)
        } else {
          setError(true)
        }
      })
    return () => { cancelled = true }
  }, [id, limit, days, minReviews, fallback])

  return { rows, error, isDemo }
}

function MaybeLink({ href, className, children }: { href: string | null; className: string; children: ReactNode }) {
  return href ? (
    <Link href={href} className={className}>{children}</Link>
  ) : (
    <div className={className}>{children}</div>
  )
}

function DemoTag({ light = false }: { light?: boolean }) {
  return (
    <span
      className={`shrink-0 border px-1 font-mono text-[9px] font-bold uppercase tracking-widest ${
        light ? "border-white/40 text-white/60" : "border-black/40 text-black/40"
      }`}
    >
      DEMO
    </span>
  )
}

interface Props {
  id: RankingId
  label: string
}

interface HeroProps extends Props, RankingQuery {
  /** Nota mono bajo la etiqueta (p. ej. "HISTÓRICO"). */
  note?: string
  /** Enlace "[ VER TOP 10 ]" al pie (solo en Inicio). */
  moreHref?: string
  /** Datos de relleno en desarrollo si la API devuelve vacío. */
  fallback?: boolean
  /** Cartel con foto para el #01 y miniaturas para el resto (solo en Inicio). */
  withImages?: boolean
}

function RowThumb({ row }: { row: RankingRow }) {
  const ref = usePhotoRef(row.photoRef?.kind, row.photoRef?.id)
  const src = photoUrl(ref, { w: 160, ar: "1:1" })

  return (
    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden bg-black/10">
      <span className="font-mono text-sm font-black text-black/30">{row.label.charAt(0)}</span>
      <EditorialPhoto src={src} sizes="40px" />
    </div>
  )
}

/**
 * Módulo héroe de "Pulso de la comunidad": ancho completo. Con `withImages`, el #01 es
 * un cartel 4:5 con la foto en duotono naranja y el resto filas con miniatura; sin foto
 * (o sin `withImages`) cae al bloque naranja tipográfico. Cada fila enlaza a su ficha.
 */
export function RankingHeroCard({
  id,
  label,
  limit,
  days,
  minReviews,
  note,
  moreHref,
  fallback = true,
  withImages = false,
}: HeroProps) {
  const { rows, error, isDemo } = useRankingRows(id, { limit, days, minReviews }, fallback)
  const [first, ...rest] = rows ?? []
  const firstRef = usePhotoRef(withImages ? first?.photoRef?.kind : undefined, first?.photoRef?.id)
  const firstSrc = photoUrl(firstRef, { w: 900, ar: "4:5" })
  // Mientras se resuelve la foto se reserva el cartel (sin saltos); si no hay foto, bloque compacto.
  const showPoster = withImages && !!first?.photoRef && firstRef !== null

  return (
    <div className="bg-white p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-black/50">{label}</p>
          {note && <p className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-black/35">{note}</p>}
        </div>
        {isDemo && <DemoTag />}
      </div>

      {rows === null ? (
        <div className="mt-3 h-24 w-full animate-pulse bg-black/10" />
      ) : error || !first ? (
        <p className="py-6 font-mono text-xs font-bold uppercase tracking-widest text-black/40">SIN DATOS</p>
      ) : (
        <>
          {showPoster ? (
            <MaybeLink
              href={first.href}
              className="group relative -mx-5 mt-3 block aspect-[4/5] overflow-hidden bg-[#FF3B00] text-white"
            >
              <EditorialPhoto src={firstSrc} alt={first.label} sizes="(max-width: 768px) 100vw, 768px" tint />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/35" />
              <span className="absolute left-5 top-4 font-mono text-6xl font-black leading-none">#01</span>
              {first.href && (
                <span className="absolute right-5 top-4 font-mono text-3xl font-black">-&gt;</span>
              )}
              <div className="absolute inset-x-5 bottom-5">
                <p className="break-words font-sans text-3xl font-black uppercase leading-none">{first.label}</p>
                <p className="mt-2 font-mono text-xs font-bold text-white/80">{first.value}</p>
              </div>
            </MaybeLink>
          ) : (
            <MaybeLink
              href={first.href}
              className="group -mx-5 mt-3 flex items-center gap-4 bg-[#FF3B00] px-5 py-5 text-white transition-colors hover:bg-black"
            >
              <span className="font-mono text-5xl font-black leading-none">#01</span>
              <div className="min-w-0 flex-1">
                <p className="break-words font-sans text-2xl font-black uppercase leading-tight">{first.label}</p>
                <p className="mt-1 font-mono text-xs font-bold text-white/80">{first.value}</p>
              </div>
              {first.href && <span className="shrink-0 font-mono text-2xl font-black">-&gt;</span>}
            </MaybeLink>
          )}

          <div className="mt-1 flex flex-col">
            {rest.map((row, i) => (
              <MaybeLink
                key={`${row.label}-${i}`}
                href={row.href}
                className="group flex items-center gap-3 border-t border-black/15 py-3 transition-colors hover:bg-black/5 first:border-t-0"
              >
                <span className="font-mono text-sm font-black text-black/40">{String(i + 2).padStart(2, "0")}</span>
                {withImages && row.photoRef && <RowThumb row={row} />}
                <p className="min-w-0 flex-1 truncate font-sans text-sm font-bold uppercase text-black">{row.label}</p>
                <p className="shrink-0 font-mono text-[11px] text-black/50">{row.value}</p>
              </MaybeLink>
            ))}
          </div>
          {moreHref && (
            <Link
              href={moreHref}
              className="mt-3 inline-block font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#FF3B00]"
            >
              [ VER TOP 10 ] -&gt;
            </Link>
          )}
        </>
      )}
    </div>
  )
}

/**
 * Módulo compacto: solo el #01 de la categoría. Con foto (artistas y eventos) la tarjeta
 * usa la foto en B/N de fondo; sin foto (salas, géneros) es una tarjeta blanca. El naranja
 * se reserva para el héroe. Abre la pantalla de rankings en esa categoría.
 */
export function RankingTileCard({ id, label }: Props) {
  const { rows, error, isDemo } = useRankingRows(id)
  const first = rows?.[0]
  const ref = usePhotoRef(first?.photoRef?.kind, first?.photoRef?.id)
  const src = photoUrl(ref, { w: 600, ar: "1:1" })
  const hasPhoto = !!src

  return (
    <MaybeLink
      href={`/tendencias?ranking=${id}`}
      className={`group relative flex min-h-[11rem] flex-col overflow-hidden p-4 transition-colors ${
        hasPhoto ? "bg-black" : "bg-white hover:bg-black"
      }`}
    >
      {hasPhoto && (
        <>
          <EditorialPhoto src={src} sizes="(max-width: 768px) 50vw, 256px" className="opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/55" />
        </>
      )}

      <div className="relative flex items-start justify-between gap-2">
        <p
          className={`font-mono text-[10px] font-bold uppercase leading-snug tracking-[0.15em] ${
            hasPhoto ? "text-white/70" : "text-black/50 group-hover:text-white/60"
          }`}
        >
          {label}
        </p>
        {isDemo && <DemoTag light={hasPhoto} />}
      </div>

      {rows === null ? (
        <div className="relative mt-3 h-14 w-full animate-pulse bg-black/10 group-hover:bg-white/10" />
      ) : error || !first ? (
        <p className="relative mt-3 font-mono text-xs font-bold uppercase tracking-widest text-black/40">SIN DATOS</p>
      ) : (
        <div className="relative mt-auto pt-3">
          <p
            className={`font-mono text-lg font-black leading-none ${
              hasPhoto ? "text-white" : "text-black group-hover:text-[#FF3B00]"
            }`}
          >
            #01
          </p>
          <p
            className={`mt-1 line-clamp-2 break-words font-sans text-sm font-black uppercase leading-tight ${
              hasPhoto ? "text-white" : "text-black group-hover:text-white"
            }`}
          >
            {first.label}
          </p>
          <p
            className={`mt-1 font-mono text-[10px] font-bold ${
              hasPhoto ? "text-white/70" : "text-black/50 group-hover:text-white/60"
            }`}
          >
            {first.value}
          </p>
        </div>
      )}
    </MaybeLink>
  )
}
