"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ApiException } from "@/lib/api/client"
import { getDiscoveryArtists, type DiscoveryArtistFilters, type DiscoveryArtistSummaryResponse } from "@/lib/api/discovery"
import { getEvents, type EventResponse } from "@/lib/api/events"
import { totalPages as pagesOf } from "@/lib/api/page"

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

// Memoria entre visitas: al volver de una ficha el feed reaparece igual y se puede restaurar la posición.
const CACHE_MS = 10 * 60 * 1000
const pageCache = new Map<string, { artists: DiscoveryArtistSummaryResponse[]; page: number; totalPages: number; at: number }>()
let eventsCache: { events: EventResponse[]; thisWeek: EventResponse[] } = { events: [], thisWeek: [] }

function freshPages(key: string) {
  const hit = pageCache.get(key)
  return hit && Date.now() - hit.at < CACHE_MS ? hit : null
}

export type FeedError = "login" | "failed" | null

export function feedErrorOf(e: unknown): FeedError {
  return e instanceof ApiException && (e.status === 401 || e.status === 403) ? "login" : "failed"
}

/** Lista paginada de artistas. Los géneros favoritos suben posiciones dentro de cada página, no filtran. */
export function useArtistPages(filters: DiscoveryArtistFilters, favoriteGenres: string[], reloadKey: string) {
  const key = `${JSON.stringify(filters)}|${reloadKey}`
  const [initial] = useState(() => freshPages(key))
  const [artists, setArtists] = useState<DiscoveryArtistSummaryResponse[]>(initial?.artists ?? [])
  const [page, setPage] = useState(initial?.page ?? 0)
  const [totalPages, setTotalPages] = useState(initial?.totalPages ?? 1)
  const [loading, setLoading] = useState(!initial)
  const [error, setError] = useState<FeedError>(null)
  const requestRef = useRef(0)
  const favsRef = useRef(favoriteGenres)
  favsRef.current = favoriteGenres

  const load = useCallback(
    (nextPage: number) => {
      const request = ++requestRef.current
      setLoading(true)
      setError(null)
      getDiscoveryArtists({ ...filters, page: nextPage, size: 10 })
        .then((res) => {
          if (request !== requestRef.current) return
          const fits = (a: DiscoveryArtistSummaryResponse) => a.genres.some((g) => favsRef.current.includes(g))
          const ordered = [...res.content].sort((a, b) => Number(fits(b)) - Number(fits(a)))
          const previous = nextPage === 0 ? [] : (pageCache.get(key)?.artists ?? [])
          const all = [...previous, ...ordered]
          pageCache.set(key, { artists: all, page: nextPage, totalPages: pagesOf(res), at: Date.now() })
          setArtists(all)
          setPage(nextPage)
          setTotalPages(pagesOf(res))
          setLoading(false)
        })
        .catch((e) => {
          if (request !== requestRef.current) return
          setError(feedErrorOf(e))
          setLoading(false)
        })
    },
    // filters se compara por contenido a través de la clave
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  )

  useEffect(() => {
    const hit = freshPages(key)
    if (hit) {
      requestRef.current++
      setArtists(hit.artists)
      setPage(hit.page)
      setTotalPages(hit.totalPages)
      setError(null)
      setLoading(false)
      return
    }
    setArtists([])
    load(0)
  }, [key, load])

  const hasMore = page < totalPages - 1
  const loadMore = useCallback(() => load(page + 1), [load, page])
  const retry = useCallback(() => load(0), [load])

  return { artists, loading, error, hasMore, loadMore, retry }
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
