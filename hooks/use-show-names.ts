"use client"

import { useEffect, useState } from "react"
import { getShows } from "@/lib/api/shows"

/** Cache en memoria (30 s) para que varias listas de la misma visita no repitan la petición de producciones. */
let cache: { at: number; promise: Promise<Map<string, string>> } | null = null
const TTL_MS = 30_000

function loadNames(): Promise<Map<string, string>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.promise
  const promise = getShows()
    .then((shows) => new Map(shows.map((s) => [s.id, s.name || "Sin nombre"] as const)))
    .catch(() => {
      cache = null
      return new Map<string, string>()
    })
  cache = { at: Date.now(), promise }
  return promise
}

/** Nombres de las producciones de la promotora por id (null mientras carga). */
export function useShowNames(): Map<string, string> | null {
  const [names, setNames] = useState<Map<string, string> | null>(null)
  useEffect(() => {
    let cancelled = false
    loadNames().then((m) => { if (!cancelled) setNames(m) })
    return () => { cancelled = true }
  }, [])
  return names
}
