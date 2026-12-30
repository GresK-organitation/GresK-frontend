"use client"

import { getArtistDiscoveryDetail } from "@/lib/api/discovery"
import { useLoad } from "@/hooks/use-load"

const cache = new Map<string, Promise<string | null>>()

function loadPhoto(artistId: string): Promise<string | null> {
  let hit = cache.get(artistId)
  if (!hit) {
    hit = getArtistDiscoveryDetail(artistId).then((a) => a.imageAssetId).catch(() => null)
    cache.set(artistId, hit)
  }
  return hit
}

/** Foto de un artista: `undefined` mientras carga, `null` si no tiene, o la referencia cruda de la API. */
export function useArtistPhoto(artistId: string): string | null | undefined {
  const { data, loading } = useLoad(artistId, () => loadPhoto(artistId))
  return loading ? undefined : data ?? null
}
