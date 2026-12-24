import { apiError, authedFetch, request, publicFetch } from "./client"
import type {
  DimensionKey,
  EventMusicDnaInsightsResponse,
  MusicDnaCardResponse,
  MusicDnaShareChannel,
  PublicMusicDnaCardResponse,
  UserMusicDnaResponse,
} from "./types/musicdna"

/** Orden fijo de los 6 vértices del radar y su nombre de eje (no cambia entre usuarios). */
export const DIMENSION_ORDER: { key: DimensionKey; axisLabel: string }[] = [
  { key: "intensidad", axisLabel: "Ritmo de vida" },
  { key: "diversidad", axisLabel: "Amplitud musical" },
  { key: "criticidad", axisLabel: "Voz propia" },
  { key: "localismo", axisLabel: "Raíces" },
  { key: "antiguedad", axisLabel: "Trayectoria" },
  { key: "autenticidad", axisLabel: "Huella real" },
]

/** Convierte el DTO en los puntos que consume MusicDnaRadarChart, en el orden fijo de ejes. */
export function toRadarPoints(dna: UserMusicDnaResponse) {
  return DIMENSION_ORDER.map(({ key, axisLabel }) => ({
    key,
    label: axisLabel,
    score: dna[key].score,
  }))
}

// ── Histórico ────────────────────────────────────────────────────────────────

/**
 * GET /me/music-dna/history. Snapshots ordenados del más reciente al más
 * antiguo. `limit` es opcional (backend: default 12, máx 52).
 */
export async function getMyMusicDnaHistory(limit?: number): Promise<UserMusicDnaResponse[]> {
  const query = limit != null ? `?limit=${limit}` : ""
  return request<UserMusicDnaResponse[]>(`/api/v1/users/me/music-dna/history${query}`, "Error al cargar el histórico de tu ADN musical")
}

/**
 * POST /me/music-dna/card. Genera (o reutiliza si no ha cambiado el ADN) la
 * carta compartible. Lanza ApiError(409) si dataSufficiency es
 * INSUFFICIENT — el llamador debe deshabilitar/ocultar el botón "Compartir"
 * en ese estado en vez de depender de este error.
 */
export async function generateMusicDnaCard(): Promise<MusicDnaCardResponse> {
  const res = await authedFetch("/api/v1/users/me/music-dna/card", { method: "POST" })
  if (!res.ok) {
    if (res.status === 409) {
      throw await apiError(res, "Necesitas más datos para generar tu carta de ADN musical")
    }
    throw await apiError(res, "Error al generar la carta de tu ADN musical")
  }
  return res.json()
}

/**
 * GET /music-dna/cards/{shareToken} — público, sin auth. Nunca incluye
 * userId ni nada identificable. Devuelve null si el token no existe (404).
 */
export async function getPublicMusicDnaCard(shareToken: string): Promise<PublicMusicDnaCardResponse | null> {
  const res = await publicFetch(`/api/v1/music-dna/cards/${shareToken}`)
  if (res.status === 404) return null
  if (!res.ok) {
    throw await apiError(res, "Error al cargar la carta de ADN musical")
  }
  return res.json()
}

/**
 * POST /music-dna/cards/{shareToken}/shares — público, sin auth. Llamar tras
 * el share sheet nativo, solo para analítica. El
 * backend cuenta una vez por carta, canal y día. 202 sin body.
 */
export async function recordMusicDnaCardShare(shareToken: string, channel: MusicDnaShareChannel): Promise<void> {
  await request(`/api/v1/music-dna/cards/${shareToken}/shares`, "Error al registrar que se ha compartido", "POST", { channel })
}

/**
 * GET /events/{eventId}/music-dna-insights — auth, rol PROMOTER. Devuelve null
 * cuando el evento no existe o no es tuyo (404).
 */
export async function getEventMusicDnaInsights(eventId: string): Promise<EventMusicDnaInsightsResponse | null> {
  const res = await authedFetch(`/api/v1/events/${eventId}/music-dna-insights`)
  if (res.status === 404) return null
  if (!res.ok) {
    throw await apiError(res, "Error al cargar el ADN musical del público")
  }
  return res.json()
}

// ── Llamadas ─────────────────────────────────────────────────────────────────

/** GET /me/music-dna. Devuelve null cuando el backend responde 204 (usuario sin ADN calculado aún). */
export async function getMyMusicDna(): Promise<UserMusicDnaResponse | null> {
  const res = await authedFetch("/api/v1/users/me/music-dna")
  if (res.status === 204) return null
  if (!res.ok) {
    throw await apiError(res, "Error al cargar tu ADN musical")
  }
  return res.json()
}

/** GET /{userId}/music-dna. Devuelve null cuando el backend responde 404 (ese usuario no tiene ADN calculado). */
export async function getUserMusicDna(userId: string): Promise<UserMusicDnaResponse | null> {
  const res = await authedFetch(`/api/v1/users/${userId}/music-dna`)
  if (res.status === 404) return null
  if (!res.ok) {
    throw await apiError(res, "Error al cargar el ADN musical")
  }
  return res.json()
}
