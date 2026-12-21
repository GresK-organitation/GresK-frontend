import { authedFetch, apiError } from "./client"

// ── Enums ────────────────────────────────────────────────────────────────────

export type TastemakerType = "PROMOTER" | "LABEL" | "JOURNALIST" | "LOCAL_ARTIST" | "MEDIA_OUTLET"
export type TastemakerStatus = "VERIFIED" | "REVOKED"
export type RecommendationTargetType = "EVENT" | "ARTIST" | "VENUE" | "CURATED_LIST"
export type RecommendationStatus = "DRAFT" | "PUBLISHED" | "RETRACTED"

export const TASTEMAKER_TYPE_LABELS: Record<TastemakerType, string> = {
  PROMOTER: "Promotora",
  LABEL: "Sello",
  JOURNALIST: "Periodista",
  LOCAL_ARTIST: "Artista local",
  MEDIA_OUTLET: "Medio",
}

export const RECOMMENDATION_TARGET_LABELS: Record<RecommendationTargetType, string> = {
  EVENT: "Evento",
  ARTIST: "Artista",
  VENUE: "Recinto",
  CURATED_LIST: "Lista",
}

// ── Tipos ────────────────────────────────────────────────────────────────────

export interface TastemakerResponse {
  id: string
  accountId: string
  type: TastemakerType
  displayName: string
  bio: string | null
  status: TastemakerStatus
  createdAt: string
  verifiedAt: string | null
}

export interface InviteTastemakerRequest {
  accountId: string
  type: TastemakerType
  displayName: string
  bio?: string
}

export interface RecommendationResponse {
  id: string
  tastemakerId: string
  targetType: RecommendationTargetType
  targetId: string
  note: string | null
  sponsored: boolean
  sponsorName: string | null
  status: RecommendationStatus
  conflictOfInterest: boolean
  publishedAt: string | null
}

export interface CreateRecommendationRequest {
  targetType: RecommendationTargetType
  targetId: string
  note?: string
  sponsored: boolean
  sponsorName?: string
}

async function readError(res: Response, fallback: string): Promise<never> {
  throw await apiError(res, fallback)
}

// ── Perfiles de tastemaker ───────────────────────────────────────────────────

export async function inviteTastemaker(payload: InviteTastemakerRequest): Promise<TastemakerResponse> {
  const res = await authedFetch("/api/v1/tastemakers", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await readError(res, "Error al invitar al creador")
  return res.json()
}

export async function revokeTastemaker(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/tastemakers/${id}/revoke`, { method: "POST" })
  if (!res.ok) await readError(res, "Error al revocar el acceso del creador")
}

export async function getTastemaker(id: string): Promise<TastemakerResponse> {
  const res = await authedFetch(`/api/v1/tastemakers/${id}`)
  if (!res.ok) await readError(res, "Creador no encontrado")
  return res.json()
}

/** Devuelve null si la cuenta autenticada no tiene perfil de creador (404). */
export async function getMyTastemakerProfile(): Promise<TastemakerResponse | null> {
  const res = await authedFetch("/api/v1/users/me/tastemaker-profile")
  if (res.status === 404) return null
  if (!res.ok) await readError(res, "Error al cargar tu perfil de creador")
  return res.json()
}

export async function listTastemakers(params?: {
  status?: TastemakerStatus
  page?: number
  size?: number
}): Promise<TastemakerResponse[]> {
  const qs = new URLSearchParams()
  if (params?.status) qs.set("status", params.status)
  qs.set("page", String(params?.page ?? 0))
  qs.set("size", String(params?.size ?? 20))

  const res = await authedFetch(`/api/v1/tastemakers?${qs.toString()}`)
  if (!res.ok) await readError(res, "Error al cargar los creadores")
  return res.json()
}

// ── Follow ───────────────────────────────────────────────────────────────────

export async function followTastemaker(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/tastemakers/${id}/follow`, { method: "POST" })
  if (!res.ok) await readError(res, "Error al seguir al creador")
}

export async function unfollowTastemaker(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/tastemakers/${id}/follow`, { method: "DELETE" })
  if (!res.ok) await readError(res, "Error al dejar de seguir al creador")
}

/** IDs de usuario en bruto — resuelve perfiles aparte si hace falta mostrar tarjetas. */
export async function getTastemakerFollowers(id: string, page = 0, size = 20): Promise<string[]> {
  const res = await authedFetch(`/api/v1/tastemakers/${id}/followers?page=${page}&size=${size}`)
  if (!res.ok) await readError(res, "Error al cargar los seguidores")
  return res.json()
}

/** IDs de todos los creadores que sigues (hasta 500) — resuelve con getTastemaker() para mostrar tarjetas. */
export async function getFollowedTastemakers(): Promise<string[]> {
  const size = 100
  const all: string[] = []
  for (let page = 0; page < 5; page++) {
    const res = await authedFetch(`/api/v1/users/me/followed-tastemakers?page=${page}&size=${size}`)
    if (!res.ok) await readError(res, "Error al cargar los creadores que sigues")
    const ids: string[] = await res.json()
    all.push(...ids)
    if (ids.length < size) break
  }
  return all
}

// ── Recomendaciones ──────────────────────────────────────────────────────────

export async function createRecommendation(payload: CreateRecommendationRequest): Promise<RecommendationResponse> {
  const res = await authedFetch("/api/v1/tastemakers/recommendations", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await readError(res, "Error al crear la recomendación")
  return res.json()
}

export async function publishRecommendation(id: string): Promise<RecommendationResponse> {
  const res = await authedFetch(`/api/v1/tastemakers/recommendations/${id}/publish`, { method: "POST" })
  if (!res.ok) await readError(res, "Error al publicar la recomendación")
  return res.json()
}

export async function retractRecommendation(id: string): Promise<RecommendationResponse> {
  const res = await authedFetch(`/api/v1/tastemakers/recommendations/${id}/retract`, { method: "POST" })
  if (!res.ok) await readError(res, "Error al retirar la recomendación")
  return res.json()
}

export async function getRecommendation(id: string): Promise<RecommendationResponse> {
  const res = await authedFetch(`/api/v1/tastemakers/recommendations/${id}`)
  if (!res.ok) await readError(res, "Recomendación no encontrada")
  return res.json()
}

/** Solo recomendaciones publicadas — vista pública del perfil de un creador. */
export async function getTastemakerRecommendations(
  id: string,
  page = 0,
  size = 20,
): Promise<RecommendationResponse[]> {
  const res = await authedFetch(`/api/v1/tastemakers/${id}/recommendations?page=${page}&size=${size}`)
  if (!res.ok) await readError(res, "Error al cargar las recomendaciones")
  return res.json()
}

/** Todas las recomendaciones (cualquier estado) — solo accesible por el dueño del perfil. */
export async function getTastemakerRecommendationsManage(
  id: string,
  page = 0,
  size = 20,
): Promise<RecommendationResponse[]> {
  const res = await authedFetch(`/api/v1/tastemakers/${id}/recommendations/manage?page=${page}&size=${size}`)
  if (!res.ok) await readError(res, "Error al cargar tus recomendaciones")
  return res.json()
}

/** Feed cronológico de recomendaciones de los creadores que sigues. */
export async function getTastemakerFeed(page = 0, size = 20): Promise<RecommendationResponse[]> {
  const res = await authedFetch(`/api/v1/users/me/tastemaker-feed?page=${page}&size=${size}`)
  if (!res.ok) await readError(res, "Error al cargar tu feed de creadores")
  return res.json()
}
