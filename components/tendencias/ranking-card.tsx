"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { useLoad } from "@/hooks/use-load"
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
      return data.map((a) => ({ label: a.artistName, value: `${a.reviewCount} reseñas`, href: `/descubre/${a.artistId}` }))
    }
    case "artists-top-rated": {
      const data = await getTopRatedArtists({ minReviews, limit })
      return data.map((a) => ({
        label: a.artistName,
        value: `${a.avgRating.toFixed(1)} ★ (${a.reviewCount})`,
        href: `/descubre/${a.artistId}`,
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
      return data.map((e) => ({ label: e.eventTitle, value: `${e.reviewCount} reseñas`, href: `/events/${e.eventId}` }))
    }
    case "events-highest-sell-through": {
      const data = await getHighestSellThroughEvents({ from, to, limit })
      return data.map((e) => ({
        label: e.eventTitle,
        value: `${Math.round(e.sellThroughPercent)}% vendido`,
        href: `/events/${e.eventId}`,
      }))
    }
  }
}

function MaybeLink({ href, className, children }: { href: string | null; className: string; children: ReactNode }) {
  return href ? (
    <Link href={href} className={className}>{children}</Link>
  ) : (
    <div className={className}>{children}</div>
  )
}

interface Props extends RankingQuery {
  id: RankingId
  label: string
  /** Nota mono bajo la etiqueta (p. ej. "HISTÓRICO"). */
  note?: string
}

/** Un ranking a ancho completo: el #01 en un bloque naranja y el resto en filas. Cada fila enlaza a su ficha. */
export function RankingCard({ id, label, limit, days, minReviews, note }: Props) {
  const { data: rows, error, loading } = useLoad([id, limit, days, minReviews].join(":"), () =>
    fetchRanking(id, { limit, days, minReviews }),
  )
  const [first, ...rest] = rows ?? []

  return (
    <div className="bg-white p-5">
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-black/50">{label}</p>
      {note && <p className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-black/35">{note}</p>}

      {loading ? (
        <div className="mt-3 h-24 w-full animate-pulse bg-black/10" />
      ) : error || !first ? (
        <p className="py-6 font-mono text-xs font-bold uppercase tracking-widest text-black/40">SIN DATOS</p>
      ) : (
        <>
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

          <div className="mt-1 flex flex-col">
            {rest.map((row, i) => (
              <MaybeLink
                key={`${row.label}-${i}`}
                href={row.href}
                className="group flex items-center gap-3 border-t border-black/15 py-3 transition-colors hover:bg-black/5 first:border-t-0"
              >
                <span className="font-mono text-sm font-black text-black/40">{String(i + 2).padStart(2, "0")}</span>
                <p className="min-w-0 flex-1 truncate font-sans text-sm font-bold uppercase text-black">{row.label}</p>
                <p className="shrink-0 font-mono text-[11px] text-black/50">{row.value}</p>
              </MaybeLink>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
