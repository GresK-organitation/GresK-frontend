"use client"

import { useCallback, useEffect, useState } from "react"
import type { DiscoveryArtistSummaryResponse, SizeTier } from "@/lib/api/discovery"
import { levelOfTier, type DepthLevel } from "@/lib/discovery/depth"

const KEY = "gresk_descent_log"
const EVENT = "gresk-descent-log"

export type LoggedArtist = Pick<DiscoveryArtistSummaryResponse, "artistId" | "name" | "origin" | "genres" | "sizeTier">

export type DiscoverySource = "save" | "want" | "listen" | "ficha"

/** Un artista descubierto: se guarda el nivel y el tier del momento para poder decir "lo viste antes". */
export interface DiscoveryEntry {
  artistId: string
  name: string
  origin: string
  genres: string[]
  tier: SizeTier
  level: DepthLevel
  at: string
  sources: DiscoverySource[]
}

function read(): DiscoveryEntry[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as DiscoveryEntry[]
  } catch {
    return []
  }
}

function write(entries: DiscoveryEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(-300)))
  } catch {
    // almacenamiento no disponible: el registro dura solo la sesión
  }
  window.dispatchEvent(new Event(EVENT))
}

/**
 * Registro local de descubrimientos (fase navegador). Cuando exista el endpoint de backend
 * (ver docs/BACKEND_PENDIENTE_DESCENSO.md) este hook es el único que hay que cambiar.
 */
export function useDiscoveryLog() {
  const [entries, setEntries] = useState<DiscoveryEntry[]>([])

  useEffect(() => {
    const sync = () => setEntries(read())
    sync()
    window.addEventListener(EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  const discover = useCallback((artist: LoggedArtist, source: DiscoverySource) => {
    if (artist.artistId.startsWith("demo-")) return
    const all = read()
    const existing = all.find((e) => e.artistId === artist.artistId)
    if (existing) {
      if (existing.sources.includes(source)) return
      existing.sources.push(source)
    } else {
      all.push({
        artistId: artist.artistId,
        name: artist.name,
        origin: artist.origin,
        genres: artist.genres,
        tier: artist.sizeTier,
        level: levelOfTier(artist.sizeTier),
        at: new Date().toISOString(),
        sources: [source],
      })
    }
    write(all)
  }, [])

  const forget = useCallback((artistId: string, source: DiscoverySource) => {
    const all = read()
      .map((e) => (e.artistId === artistId ? { ...e, sources: e.sources.filter((s) => s !== source) } : e))
      .filter((e) => e.sources.length > 0)
    write(all)
  }, [])

  const record = entries.reduce<number>((max, e) => Math.max(max, e.level), 0) as DepthLevel

  return { entries, discover, forget, record, count: entries.length }
}
