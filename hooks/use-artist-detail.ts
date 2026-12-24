"use client"

import { getArtistDiscoveryDetail } from "@/lib/api/discovery"
import type { ArtistDiscoveryDetailResponse } from "@/lib/api/types/discovery"
import { useLoad } from "@/hooks/use-load"

type Detail = ArtistDiscoveryDetailResponse | null

// Caché de sesión: las tarjetas piden el detalle al acercarse al viewport y varias vistas
// (tarjeta + visor de historias) pueden pedir el mismo artista.
const cache = new Map<string, Detail>()
const inflight = new Map<string, Promise<Detail>>()

function loadDetail(artistId: string): Promise<Detail> {
  const pending = inflight.get(artistId)
  if (pending) return pending
  const promise = getArtistDiscoveryDetail(artistId)
    .then((detail) => {
      cache.set(artistId, detail)
      return detail
    })
    // Un fallo (p. ej. sin sesión) no se guarda: se reintenta la próxima vez.
    .catch(() => null)
    .finally(() => inflight.delete(artistId))
  inflight.set(artistId, promise)
  return promise
}

export function useArtistDetail(artistId: string, enabled: boolean): { detail: Detail; loading: boolean } {
  const known = cache.get(artistId)
  const { data, loading } = useLoad(enabled && !known ? artistId : null, () => loadDetail(artistId))
  if (known) return { detail: known, loading: false }
  return { detail: enabled && !loading ? data ?? null : null, loading }
}
