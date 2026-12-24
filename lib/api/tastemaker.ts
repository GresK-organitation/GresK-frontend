import { apiError, authedFetch, request } from "./client"
import { allPages } from "./page"
import type { PageResponse } from "./types/page"
import type {
  CreateRecommendationRequest,
  InviteTastemakerRequest,
  RecommendationResponse,
  RecommendationTargetType,
  TastemakerResponse,
  TastemakerStatus,
  TastemakerType,
} from "./types/tastemaker"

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
// ── Perfiles de tastemaker ───────────────────────────────────────────────────

export async function inviteTastemaker(payload: InviteTastemakerRequest): Promise<TastemakerResponse> {
  return request<TastemakerResponse>("/api/v1/tastemakers", "Error al invitar al creador", "POST", payload)
}

export async function revokeTastemaker(id: string): Promise<void> {
  await request(`/api/v1/tastemakers/${id}/revoke`, "Error al revocar el acceso del creador", "POST")
}

export async function getTastemaker(id: string): Promise<TastemakerResponse> {
  return request<TastemakerResponse>(`/api/v1/tastemakers/${id}`, "Creador no encontrado")
}

/** Devuelve null si la cuenta autenticada no tiene perfil de creador (404). */
export async function getMyTastemakerProfile(): Promise<TastemakerResponse | null> {
  const res = await authedFetch("/api/v1/users/me/tastemaker-profile")
  if (res.status === 404) return null
  if (!res.ok) throw await apiError(res, "Error al cargar tu perfil de creador")
  return res.json()
}

export async function listTastemakers(params?: {
  status?: TastemakerStatus
  page?: number
  size?: number
}): Promise<PageResponse<TastemakerResponse>> {
  const qs = new URLSearchParams()
  if (params?.status) qs.set("status", params.status)
  qs.set("page", String(params?.page ?? 0))
  qs.set("size", String(params?.size ?? 20))

  return request<PageResponse<TastemakerResponse>>(`/api/v1/tastemakers?${qs.toString()}`, "Error al cargar los creadores")
}

// ── Follow ───────────────────────────────────────────────────────────────────

export async function followTastemaker(id: string): Promise<void> {
  await request(`/api/v1/tastemakers/${id}/follow`, "Error al seguir al creador", "POST")
}

export async function unfollowTastemaker(id: string): Promise<void> {
  await request(`/api/v1/tastemakers/${id}/follow`, "Error al dejar de seguir al creador", "DELETE")
}

/** IDs de usuario en bruto — resuelve perfiles aparte si hace falta mostrar tarjetas. */
export async function getTastemakerFollowers(id: string, page = 0, size = 20): Promise<PageResponse<string>> {
  return request<PageResponse<string>>(`/api/v1/tastemakers/${id}/followers?page=${page}&size=${size}`, "Error al cargar los seguidores")
}

/** IDs de todos los creadores que sigues — resuelve con getTastemaker() para mostrar tarjetas. */
export async function getFollowedTastemakers(): Promise<string[]> {
  return allPages<string>(async (page, size) => {
    const res = await authedFetch(`/api/v1/users/me/followed-tastemakers?page=${page}&size=${size}`)
    if (!res.ok) throw await apiError(res, "Error al cargar los creadores que sigues")
    return res.json()
  })
}

// ── Recomendaciones ──────────────────────────────────────────────────────────

export async function createRecommendation(payload: CreateRecommendationRequest): Promise<RecommendationResponse> {
  return request<RecommendationResponse>("/api/v1/tastemakers/recommendations", "Error al crear la recomendación", "POST", payload)
}

export async function publishRecommendation(id: string): Promise<RecommendationResponse> {
  return request<RecommendationResponse>(`/api/v1/tastemakers/recommendations/${id}/publish`, "Error al publicar la recomendación", "POST")
}

export async function retractRecommendation(id: string): Promise<RecommendationResponse> {
  return request<RecommendationResponse>(`/api/v1/tastemakers/recommendations/${id}/retract`, "Error al retirar la recomendación", "POST")
}

export async function getRecommendation(id: string): Promise<RecommendationResponse> {
  return request<RecommendationResponse>(`/api/v1/tastemakers/recommendations/${id}`, "Recomendación no encontrada")
}

/** Solo recomendaciones publicadas — vista pública del perfil de un creador. */
export async function getTastemakerRecommendations(
  id: string,
  page = 0,
  size = 20,
): Promise<PageResponse<RecommendationResponse>> {
  return request<PageResponse<RecommendationResponse>>(`/api/v1/tastemakers/${id}/recommendations?page=${page}&size=${size}`, "Error al cargar las recomendaciones")
}

/** Todas las recomendaciones (cualquier estado) — solo accesible por el dueño del perfil. */
export async function getTastemakerRecommendationsManage(
  id: string,
  page = 0,
  size = 20,
): Promise<PageResponse<RecommendationResponse>> {
  return request<PageResponse<RecommendationResponse>>(`/api/v1/tastemakers/${id}/recommendations/manage?page=${page}&size=${size}`, "Error al cargar tus recomendaciones")
}

/** Feed cronológico de recomendaciones de los creadores que sigues. */
export async function getTastemakerFeed(page = 0, size = 20): Promise<PageResponse<RecommendationResponse>> {
  return request<PageResponse<RecommendationResponse>>(`/api/v1/users/me/tastemaker-feed?page=${page}&size=${size}`, "Error al cargar tu feed de creadores")
}
