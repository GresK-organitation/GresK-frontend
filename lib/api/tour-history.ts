import { authedFetch, ApiException } from "./client"

// ── Response shapes ───────────────────────────────────────────────────────────

export interface TourHistoryEntry {
  eventId: string
  eventTitle: string
  eventDate: string
  city: string
  venue: string
  capacity: number
  ticketsSold: number
  /** Estimación (entradas vendidas × precio del evento) — no es una cifra contable exacta. */
  grossRevenue: number
  revenueCurrency: string
  feePaid: number | null
  feeCurrency: string | null
  /** Estimación (grossRevenue - feePaid) — no refleja costes de producción reales. */
  estimatedMargin: number
  contractStatus: string | null
}

// ── API functions ─────────────────────────────────────────────────────────────

export async function getArtistTourHistory(artistId: string): Promise<TourHistoryEntry[]> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/tour-history`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar el histórico de giras")
  }
  return res.json()
}
