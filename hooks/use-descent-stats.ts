"use client"

import { useEffect, useMemo, useState } from "react"
import { useDiscoveryLog } from "@/hooks/use-discovery-log"
import { loadArtistDetail } from "@/hooks/use-artist-detail"
import { splitTickets, useEnrichedTickets } from "@/hooks/use-enriched-tickets"
import { TIER_RANK } from "@/lib/discovery/depth"

export type StampReason = "attended" | "grew"

/**
 * Descubrimientos + sello "Lo viste antes". Se gana de dos formas (ambas calculadas en el cliente
 * hasta que exista el endpoint oficial, ver docs/BACKEND_PENDIENTE_DESCENSO.md):
 *  - `attended`: tienes entrada de un evento ya pasado en el que toca ese artista;
 *  - `grew`: el artista está hoy en un tier mayor que cuando lo descubriste.
 */
export function useDescentStats(loggedIn: boolean) {
  const log = useDiscoveryLog()
  const { tickets } = useEnrichedTickets(loggedIn)
  const [grew, setGrew] = useState<Set<string>>(new Set())

  // artista → fechas de los eventos pasados suyos a los que tienes entrada
  const attended = useMemo(() => {
    const byArtist = new Map<string, number[]>()
    splitTickets(tickets, Date.now()).past.forEach(({ event }) => {
      if (!event?.eventDate) return
      const t = new Date(event.eventDate).getTime()
      event.artists?.forEach((a) => byArtist.set(a.id, [...(byArtist.get(a.id) ?? []), t]))
    })
    return byArtist
  }, [tickets])

  useEffect(() => {
    let cancelled = false
    const pending = log.entries.slice(-30)
    Promise.all(pending.map((e) => loadArtistDetail(e.artistId))).then((details) => {
      if (cancelled) return
      const next = new Set<string>()
      details.forEach((d, i) => {
        if (d && TIER_RANK[d.sizeTier] > TIER_RANK[pending[i].tier]) next.add(pending[i].artistId)
      })
      setGrew(next)
    })
    return () => {
      cancelled = true
    }
  }, [log.entries])

  // "Lo viste antes": solo cuenta si descubriste al artista ANTES de ir a verle.
  const stampFor = (artistId: string): StampReason | null => {
    const discoveredAt = log.entries.find((e) => e.artistId === artistId)?.at
    const wentAfter = !!discoveredAt && (attended.get(artistId) ?? []).some((t) => t > Date.parse(discoveredAt))
    return wentAfter ? "attended" : grew.has(artistId) ? "grew" : null
  }

  const stamps = log.entries.filter((e) => stampFor(e.artistId)).length

  return { ...log, stampFor, stamps, attended }
}
