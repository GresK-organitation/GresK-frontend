import { publicRequest, request } from "./client"
import { allPages } from "./page"
import type { PageResponse } from "./types/page"
import type {
  ArtistMostReviewed,
  ArtistTopRated,
  Chronicle,
  CreateFeedSourcePayload,
  EventHighestSellThrough,
  EventMostDiscussed,
  FeedSource,
  GenreTrending,
  VenueMostVisited,
} from "./types/trends"

// ── Crónicas (público) ───────────────────────────────────────────────────────

export async function getChronicles(params?: { page?: number; size?: number }): Promise<PageResponse<Chronicle>> {
  const qs = new URLSearchParams()
  qs.set("page", String(params?.page ?? 0))
  qs.set("size", String(params?.size ?? 20))

  return publicRequest<PageResponse<Chronicle>>(`/api/v1/tendencias/chronicles?${qs.toString()}`, "Error al cargar las crónicas")
}

// ── Datos propios (público) ──────────────────────────────────────────────────

export async function getMostReviewedArtists(params?: {
  from?: string
  to?: string
  limit?: number
}): Promise<ArtistMostReviewed[]> {
  const qs = new URLSearchParams()
  if (params?.from) qs.set("from", params.from)
  if (params?.to) qs.set("to", params.to)
  qs.set("limit", String(params?.limit ?? 10))

  return publicRequest<ArtistMostReviewed[]>(`/api/v1/tendencias/artists/most-reviewed?${qs.toString()}`, "Error al cargar artistas más reseñados")
}

export async function getTopRatedArtists(params?: {
  minReviews?: number
  limit?: number
}): Promise<ArtistTopRated[]> {
  const qs = new URLSearchParams()
  qs.set("minReviews", String(params?.minReviews ?? 5))
  qs.set("limit", String(params?.limit ?? 10))

  return publicRequest<ArtistTopRated[]>(`/api/v1/tendencias/artists/top-rated?${qs.toString()}`, "Error al cargar artistas mejor valorados")
}

export async function getMostVisitedVenues(params?: {
  from?: string
  to?: string
  limit?: number
}): Promise<VenueMostVisited[]> {
  const qs = new URLSearchParams()
  if (params?.from) qs.set("from", params.from)
  if (params?.to) qs.set("to", params.to)
  qs.set("limit", String(params?.limit ?? 10))

  return publicRequest<VenueMostVisited[]>(`/api/v1/tendencias/venues/most-visited?${qs.toString()}`, "Error al cargar salas más visitadas")
}

export async function getTrendingGenres(params: {
  currentFrom: string
  currentTo: string
  previousFrom: string
  previousTo: string
  limit?: number
}): Promise<GenreTrending[]> {
  const qs = new URLSearchParams()
  qs.set("currentFrom", params.currentFrom)
  qs.set("currentTo", params.currentTo)
  qs.set("previousFrom", params.previousFrom)
  qs.set("previousTo", params.previousTo)
  qs.set("limit", String(params.limit ?? 10))

  return publicRequest<GenreTrending[]>(`/api/v1/tendencias/genres/trending?${qs.toString()}`, "Error al cargar géneros en tendencia")
}

export async function getMostDiscussedEvents(params?: {
  from?: string
  to?: string
  limit?: number
}): Promise<EventMostDiscussed[]> {
  const qs = new URLSearchParams()
  if (params?.from) qs.set("from", params.from)
  if (params?.to) qs.set("to", params.to)
  qs.set("limit", String(params?.limit ?? 10))

  return publicRequest<EventMostDiscussed[]>(`/api/v1/tendencias/events/most-discussed?${qs.toString()}`, "Error al cargar eventos más comentados")
}

export async function getHighestSellThroughEvents(params?: {
  from?: string
  to?: string
  limit?: number
}): Promise<EventHighestSellThrough[]> {
  const qs = new URLSearchParams()
  if (params?.from) qs.set("from", params.from)
  if (params?.to) qs.set("to", params.to)
  qs.set("limit", String(params?.limit ?? 10))

  return publicRequest<EventHighestSellThrough[]>(`/api/v1/tendencias/events/highest-sell-through?${qs.toString()}`, "Error al cargar eventos con mejor sell-through")
}

// ── Administración de medios (rol ADMIN) ─────────────────────────────────────

export async function listFeedSources(): Promise<FeedSource[]> {
  return allPages<FeedSource>(async (page, size) => {
    return request<PageResponse<FeedSource>>(`/api/v1/tendencias/admin/feed-sources?page=${page}&size=${size}`, "Error al cargar las fuentes")
  })
}

export async function createFeedSource(payload: CreateFeedSourcePayload): Promise<FeedSource> {
  return request<FeedSource>("/api/v1/tendencias/admin/feed-sources", "Error al crear la fuente", "POST", payload)
}

export async function approveFeedSource(id: string): Promise<FeedSource> {
  return request<FeedSource>(`/api/v1/tendencias/admin/feed-sources/${id}/approve`, "Error al aprobar la fuente", "PUT")
}

export async function rejectFeedSource(id: string): Promise<FeedSource> {
  return request<FeedSource>(`/api/v1/tendencias/admin/feed-sources/${id}/reject`, "Error al rechazar la fuente", "PUT")
}

export async function hideChronicle(id: string): Promise<void> {
  await request(`/api/v1/tendencias/admin/chronicles/${id}/hide`, "Error al ocultar la crónica", "PUT")
}
