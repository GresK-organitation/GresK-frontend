import { authedFetch, ApiException } from "./client"

// ── Tipos ────────────────────────────────────────────────────────────────────

export interface MusicDnaDimension {
  score: number   // 0-10
  label: string
}

/**
 * INSUFFICIENT (<3 eventos documentados): no mostrar el radar como perfil
 * confiable — usar el estado "ADN en formación" con ejes atenuados.
 * EMERGING (3-9) | ESTABLISHED (≥10).
 */
export type DataSufficiency = "INSUFFICIENT" | "EMERGING" | "ESTABLISHED"

export interface UserMusicDnaResponse {
  userId:          string
  intensidad:      MusicDnaDimension   // "Ritmo de vida"
  diversidad:      MusicDnaDimension   // "Amplitud musical"
  criticidad:      MusicDnaDimension   // "Voz propia"
  localismo:       MusicDnaDimension   // "Raíces"
  antiguedad:      MusicDnaDimension   // "Trayectoria"
  autenticidad:    MusicDnaDimension   // "Huella real"
  summaryPhrase:   string
  calculatedAt:    string   // ISO instant
  dataSufficiency: DataSufficiency
}

export type DimensionKey =
  | "intensidad"
  | "diversidad"
  | "criticidad"
  | "localismo"
  | "antiguedad"
  | "autenticidad"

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
  const res = await authedFetch(`/api/v1/users/me/music-dna/history${query}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar el histórico de tu ADN musical")
  }
  return res.json()
}

// ── Carta exportable/compartible ────────────────────────────────────────────

export interface MusicDnaCardResponse {
  shareToken: string
  imageUrl:   string   // PNG lista para descargar/compartir
  shareUrl:   string   // página pública /adn-musical/{shareToken}
}

/**
 * POST /me/music-dna/card. Genera (o reutiliza si no ha cambiado el ADN) la
 * carta compartible. Lanza ApiException(409) si dataSufficiency es
 * INSUFFICIENT — el llamador debe deshabilitar/ocultar el botón "Compartir"
 * en ese estado en vez de depender de este error.
 */
export async function generateMusicDnaCard(): Promise<MusicDnaCardResponse> {
  const res = await authedFetch("/api/v1/users/me/music-dna/card", { method: "POST" })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    if (res.status === 409) {
      throw new ApiException(409, body.error ?? "Necesitas más datos para generar tu carta de ADN musical")
    }
    throw new ApiException(res.status, body.error ?? "Error al generar la carta de tu ADN musical")
  }
  return res.json()
}

export interface PublicMusicDnaCardResponse {
  imageUrl:      string
  summaryPhrase: string
}

/**
 * GET /music-dna/cards/{shareToken} — público, sin auth. Nunca incluye
 * userId ni nada identificable. Devuelve null si el token no existe (404).
 */
export async function getPublicMusicDnaCard(shareToken: string): Promise<PublicMusicDnaCardResponse | null> {
  const res = await authedFetch(`/api/v1/music-dna/cards/${shareToken}`)
  if (res.status === 404) return null
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar la carta de ADN musical")
  }
  return res.json()
}

export type MusicDnaShareChannel = "instagram_stories" | "whatsapp" | "generic" | (string & {})

/**
 * POST /music-dna/cards/{shareToken}/shares — público, sin auth. Llamar tras
 * el share sheet nativo, solo para analítica de growth. 202 sin body.
 */
export async function recordMusicDnaCardShare(shareToken: string, channel: MusicDnaShareChannel): Promise<void> {
  const res = await authedFetch(`/api/v1/music-dna/cards/${shareToken}/shares`, {
    method: "POST",
    body: JSON.stringify({ channel }),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al registrar el share")
  }
}

// ── Insights B2B (dashboard de promotoras) ──────────────────────────────────

export type UpperDimensionKey =
  | "INTENSIDAD"
  | "DIVERSIDAD"
  | "CRITICIDAD"
  | "LOCALISMO"
  | "ANTIGUEDAD"
  | "AUTENTICIDAD"

export interface EventMusicDnaInsightsResponse {
  sufficientData: boolean
  sampleSize: number
  /** Vacío cuando sufficientData es false — el umbral (20 asistentes) no es configurable desde el frontend. */
  averageScores: Partial<Record<UpperDimensionKey, number>>
}

/**
 * GET /events/{eventId}/music-dna-insights — auth, rol PROMOTER, solo si el
 * evento es tuyo. Devuelve null cuando el evento no existe (404).
 */
export async function getEventMusicDnaInsights(eventId: string): Promise<EventMusicDnaInsightsResponse | null> {
  const res = await authedFetch(`/api/v1/events/${eventId}/music-dna-insights`)
  if (res.status === 404) return null
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    if (res.status === 403) {
      throw new ApiException(403, body.error ?? "Este evento no pertenece a tu cuenta de promotora")
    }
    throw new ApiException(res.status, body.error ?? "Error al cargar los insights de ADN musical")
  }
  return res.json()
}

// ── Llamadas ─────────────────────────────────────────────────────────────────

/** GET /me/music-dna. Devuelve null cuando el backend responde 204 (usuario sin ADN calculado aún). */
export async function getMyMusicDna(): Promise<UserMusicDnaResponse | null> {
  const res = await authedFetch("/api/v1/users/me/music-dna")
  if (res.status === 204) return null
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar tu ADN musical")
  }
  return res.json()
}

/** GET /{userId}/music-dna. Devuelve null cuando el backend responde 404 (ese usuario no tiene ADN calculado). */
export async function getUserMusicDna(userId: string): Promise<UserMusicDnaResponse | null> {
  const res = await authedFetch(`/api/v1/users/${userId}/music-dna`)
  if (res.status === 404) return null
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar el ADN musical")
  }
  return res.json()
}
