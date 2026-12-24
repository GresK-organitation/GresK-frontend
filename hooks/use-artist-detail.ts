"use client"

import { useEffect, useState } from "react"
import { getArtistDiscoveryDetail, type ArtistDiscoveryDetailResponse } from "@/lib/api/discovery"

type Detail = ArtistDiscoveryDetailResponse | null

// Caché de sesión: las tarjetas piden el detalle al acercarse al viewport y varias vistas
// (tarjeta + visor de historias) pueden pedir el mismo artista.
const cache = new Map<string, Detail>()
const inflight = new Map<string, Promise<Detail>>()

export function useArtistDetail(artistId: string, enabled: boolean) {
  const [detail, setDetail] = useState<Detail>(cache.get(artistId) ?? null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!enabled) return
    if (cache.has(artistId)) {
      setDetail(cache.get(artistId) ?? null)
      return
    }

    let cancelled = false
    setLoading(true)
    let promise = inflight.get(artistId)
    if (!promise) {
      promise = getArtistDiscoveryDetail(artistId).catch(() => null)
      inflight.set(artistId, promise)
    }
    promise.then((d) => {
      if (d) cache.set(artistId, d)
      inflight.delete(artistId)
      if (!cancelled) {
        setDetail(d)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [artistId, enabled])

  return { detail, loading }
}
