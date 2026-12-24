"use client"

import { useCallback, useEffect, useEffectEvent, useState } from "react"
import { ApiError } from "@/lib/api/client"
import { getDiscoveryArtists } from "@/lib/api/discovery"
import type { DiscoveryArtistFilters, DiscoveryArtistSummaryResponse } from "@/lib/api/types/discovery"
import { getEvents } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { totalPages as pagesOf } from "@/lib/api/page"

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

// Memoria entre visitas: al volver de una ficha el feed reaparece igual y se puede restaurar la posición.
const CACHE_MS = 10 * 60 * 1000
interface Pages {
  artists: DiscoveryArtistSummaryResponse[]
  page: number
  totalPages: number
}
const pageCache = new Map<string, Pages & { at: number }>()
let eventsCache: { events: EventResponse[]; thisWeek: EventResponse[] } = { events: [], thisWeek: [] }

function freshPages(key: string) {
  const hit = pageCache.get(key)
  return hit && Date.now() - hit.at < CACHE_MS ? hit : null
}

export type FeedError = "login" | "failed" | null

export function feedErrorOf(e: unknown): FeedError {
  return e instanceof ApiError && (e.status === 401 || e.status === 403) ? "login" : "failed"
}

interface Feed extends Pages {
  key: string
  /** Página que se está pidiendo, o `null` si no hay ninguna en camino. */
  pending: number | null
  error: FeedError
}

function startFeed(key: string): Feed {
  const hit = freshPages(key)
  return hit
    ? { key, artists: hit.artists, page: hit.page, totalPages: hit.totalPages, pending: null, error: null }
    : { key, artists: [], page: 0, totalPages: 1, pending: 0, error: null }
}

/** Lista paginada de artistas. Los géneros favoritos suben posiciones dentro de cada página, no filtran. */
export function useArtistPages(filters: DiscoveryArtistFilters, favoriteGenres: string[], reloadKey: string) {
  const key = `${JSON.stringify(filters)}|${reloadKey}`
  const [feed, setFeed] = useState(() => startFeed(key))
  // Al cambiar de filtros se parte de lo guardado o de cero, sin enseñar antes los artistas de los anteriores.
  if (feed.key !== key) setFeed(startFeed(key))

  const fetchPage = useEffectEvent(async (page: number): Promise<Pages> => {
    const res = await getDiscoveryArtists({ ...filters, page, size: 10 })
    const fits = (a: DiscoveryArtistSummaryResponse) => a.genres.some((g) => favoriteGenres.includes(g))
    const ordered = [...res.content].sort((a, b) => Number(fits(b)) - Number(fits(a)))
    const previous = page === 0 ? [] : feed.artists
    return { artists: [...previous, ...ordered], page, totalPages: pagesOf(res) }
  })

  useEffect(() => {
    if (feed.pending === null) return
    let cancelled = false
    fetchPage(feed.pending).then(
      (pages) => {
        if (cancelled) return
        pageCache.set(feed.key, { ...pages, at: Date.now() })
        setFeed({ key: feed.key, ...pages, pending: null, error: null })
      },
      (e: unknown) => {
        if (!cancelled) setFeed((prev) => ({ ...prev, pending: null, error: feedErrorOf(e) }))
      },
    )
    return () => { cancelled = true }
  }, [feed.key, feed.pending])

  const loadMore = useCallback(() => setFeed((prev) => ({ ...prev, pending: prev.page + 1, error: null })), [])
  const retry = useCallback(() => setFeed((prev) => ({ ...prev, pending: 0, error: null })), [])

  return {
    artists: feed.artists,
    loading: feed.pending !== null,
    error: feed.error,
    hasMore: feed.page < feed.totalPages - 1,
    loadMore,
    retry,
  }
}

/** Próximos eventos publicados, del más cercano al más lejano. Es público: también lo ven los visitantes. */
export function useUpcomingEvents() {
  const [data, setData] = useState(eventsCache)

  useEffect(() => {
    getEvents({ size: 100 })
      .then((all) => {
        const now = Date.now()
        const events = all
          .filter((e) => Date.parse(e.eventDate) >= now)
          .sort((a, b) => Date.parse(a.eventDate) - Date.parse(b.eventDate))
        eventsCache = { events, thisWeek: events.filter((e) => Date.parse(e.eventDate) <= now + WEEK_MS) }
        setData(eventsCache)
      })
      // Sin eventos el feed sigue funcionando, solo que sin carteles.
      .catch(() => {})
  }, [])

  return data
}
