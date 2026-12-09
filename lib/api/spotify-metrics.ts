import { authedFetch, ApiException } from "./client"

// ── Response shapes ───────────────────────────────────────────────────────────

export interface ArtistSpotifyMetrics {
  artistId: string
  snapshotDate: string
  spotifyPopularity: number | null
  spotifyFollowers: number | null
  lastReleaseDate: string | null
  totalReleases: number | null
  createdAt: string
}

// ── API functions ─────────────────────────────────────────────────────────────

/**
 * Devuelve null si el artista no está vinculado a Spotify o aún no se ha
 * generado ningún snapshot (el job corre cada 3 días) — estado esperado, no error.
 */
export async function getArtistSpotifyMetrics(artistId: string): Promise<ArtistSpotifyMetrics | null> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/spotify-metrics`)
  if (res.status === 404) return null
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar las métricas de Spotify")
  }
  return res.json()
}
