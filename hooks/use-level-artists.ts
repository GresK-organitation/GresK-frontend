"use client"

import { useEffect, useState } from "react"
import {
  getDiscoveryArtists,
  type DiscoveryArtistFilters,
  type DiscoveryArtistSummaryResponse,
} from "@/lib/api/discovery"
import { LEVELS, type DepthLevel } from "@/lib/discovery/depth"
import { demoArtists } from "@/lib/discovery/descent-demo"

const PER_LEVEL = 5
const cache = new Map<string, { artists: DiscoveryArtistSummaryResponse[]; broadened: boolean }>()

/**
 * Artistas de un nivel. Primero con los géneros elegidos; si no hay, sin género (`broadened`).
 * `round` pide "más como estos": si la página siguiente está vacía vuelve a la primera.
 */
export function useLevelArtists(level: DepthLevel, genres: string[], round: number, demo: boolean) {
  const key = `${level}|${genres.join(",")}|${round}|${demo}`
  const [state, setState] = useState(() => cache.get(key) ?? null)
  const [error, setError] = useState(false)

  useEffect(() => {
    const hit = cache.get(key)
    if (hit) {
      setState(hit)
      setError(false)
      return
    }
    setState(null)
    setError(false)
    if (demo) {
      const value = { artists: demoArtists(level, genres, round), broadened: false }
      cache.set(key, value)
      setState(value)
      return
    }

    let cancelled = false
    const base: DiscoveryArtistFilters = { sizeTiers: LEVELS[level].tiers, sort: "GRESK_SCORE", size: PER_LEVEL }

    async function run() {
      const attempt = (filters: DiscoveryArtistFilters) => getDiscoveryArtists(filters).then((r) => r.content)
      let artists = await attempt({ ...base, genres: genres as DiscoveryArtistFilters["genres"], page: round })
      if (artists.length === 0 && round > 0) {
        artists = await attempt({ ...base, genres: genres as DiscoveryArtistFilters["genres"], page: 0 })
      }
      let broadened = false
      if (artists.length === 0 && genres.length > 0) {
        artists = await attempt({ ...base, page: round })
        if (artists.length === 0 && round > 0) artists = await attempt({ ...base, page: 0 })
        broadened = artists.length > 0
      }
      return { artists, broadened }
    }

    run()
      .then((value) => {
        if (cancelled) return
        cache.set(key, value)
        setState(value)
      })
      .catch(() => !cancelled && setError(true))
    return () => {
      cancelled = true
    }
    // genres se compara por contenido a través de la clave
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { artists: state?.artists ?? [], broadened: state?.broadened ?? false, loading: !state && !error, error }
}
