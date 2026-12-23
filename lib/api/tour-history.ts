import { authedFetch, apiError } from "./client"

// ── Response shapes ───────────────────────────────────────────────────────────

export interface TourHistoryEntry {
  eventId: string
  eventTitle: string
  eventDate: string
  city: string
  venue: string
  capacity: number
  ticketsSold: number
  /** Lo pagado por las entradas; null, igual que su moneda, si el evento no tiene precio. */
  grossRevenue: number | null
  revenueCurrency: string | null
  feePaid: number | null
  feeCurrency: string | null
  /** Entradas menos caché, sin costes de producción; null si falta alguno o están en monedas distintas. */
  estimatedMargin: number | null
  /** Estado del contrato, o NO_CONTRACT. */
  contractStatus: string
}

// ── API functions ─────────────────────────────────────────────────────────────

export async function getArtistTourHistory(artistId: string): Promise<TourHistoryEntry[]> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/tour-history`)
  if (!res.ok) {
    throw await apiError(res, "Error al cargar el histórico de giras")
  }
  return res.json()
}
