"use client"

import { useEffect, useState } from "react"
import { getArtistDiscoveryDetail } from "@/lib/api/discovery"
import { getEvent } from "@/lib/api/events"

export type PhotoKind = "artist" | "event"

const cache = new Map<string, Promise<string | null>>()

function cached(key: string, load: () => Promise<string | null>): Promise<string | null> {
  let hit = cache.get(key)
  if (!hit) {
    hit = load().catch(() => null)
    cache.set(key, hit)
  }
  return hit
}

export function loadPhotoRef(kind: PhotoKind, id: string): Promise<string | null> {
  return kind === "artist"
    ? cached(`artist:${id}`, () => getArtistDiscoveryDetail(id).then((a) => a.imageAssetId))
    : cached(`event:${id}`, () => getEvent(id).then((e) => e.coverImageUrl))
}

/** `undefined` mientras carga, `null` si no hay foto, o la referencia cruda de la API. */
export function usePhotoRef(kind: PhotoKind | undefined, id: string | undefined): string | null | undefined {
  const [ref, setRef] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    if (!kind || !id) {
      setRef(null)
      return
    }
    let cancelled = false
    setRef(undefined)
    loadPhotoRef(kind, id).then((r) => {
      if (!cancelled) setRef(r)
    })
    return () => {
      cancelled = true
    }
  }, [kind, id])

  return ref
}
