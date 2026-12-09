import { authedFetch, ApiException } from "./client"

// ── Response shapes ───────────────────────────────────────────────────────────

export interface TractionSnapshot {
  artistId: string
  snapshotDate: string
  bandsintownFollowers: number
  bandsintownUpcomingShows: number
  geographicTraction: unknown[]
  createdAt: string
}

// ── API functions ─────────────────────────────────────────────────────────────

/**
 * Devuelve null si aún no se ha generado ningún snapshot para el artista
 * (el job corre cada 3 días) — es un estado esperado, no un error.
 */
export async function getArtistTraction(artistId: string): Promise<TractionSnapshot | null> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/traction`)
  if (res.status === 404) return null
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar la tracción del artista")
  }
  return res.json()
}
