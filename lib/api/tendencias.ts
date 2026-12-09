import { authedFetch, ApiException } from "./client"

// ── Tipos ────────────────────────────────────────────────────────────────────

export type FeedSourceStatus = "PENDING_APPROVAL" | "APPROVED" | "REJECTED"

export interface FeedSource {
  id: string
  name: string
  feedUrl: string
  sourceUrl: string | null
  status: FeedSourceStatus
  requestedAt: string
  reviewedAt: string | null
  lastFetchedAt: string | null
}

export interface CreateFeedSourcePayload {
  name: string
  feedUrl: string
  sourceUrl?: string
}

export interface Chronicle {
  id: string
  title: string
  excerpt: string
  link: string
  sourceName: string
  sourceUrl: string
  originalPublishedAt: string
  ingestedAt: string
  /** Portada del artículo; el backend aún no la guarda (se añadirá junto con la ingesta). */
  imageUrl?: string | null
}

export interface ArtistMostReviewed {
  artistId: string
  artistName: string
  reviewCount: number
}

export interface ArtistTopRated {
  artistId: string
  artistName: string
  avgRating: number
  reviewCount: number
}

export interface VenueMostVisited {
  venueName: string
  attendeeCount: number
  eventCount: number
}

export interface GenreTrending {
  genre: string
  currentCount: number
  previousCount: number
  growthPercent: number
}

export interface EventMostDiscussed {
  eventId: string
  eventTitle: string
  reviewCount: number
}

export interface EventHighestSellThrough {
  eventId: string
  eventTitle: string
  sellThroughPercent: number
}

// ── Crónicas (público) ───────────────────────────────────────────────────────

export async function getChronicles(params?: { page?: number; size?: number }): Promise<Chronicle[]> {
  const qs = new URLSearchParams()
  qs.set("page", String(params?.page ?? 0))
  qs.set("size", String(params?.size ?? 20))

  const res = await authedFetch(`/api/v1/tendencias/chronicles?${qs.toString()}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar las crónicas")
  }
  return res.json()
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

  const res = await authedFetch(`/api/v1/tendencias/artists/most-reviewed?${qs.toString()}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar artistas más reseñados")
  }
  return res.json()
}

export async function getTopRatedArtists(params?: {
  minReviews?: number
  limit?: number
}): Promise<ArtistTopRated[]> {
  const qs = new URLSearchParams()
  qs.set("minReviews", String(params?.minReviews ?? 5))
  qs.set("limit", String(params?.limit ?? 10))

  const res = await authedFetch(`/api/v1/tendencias/artists/top-rated?${qs.toString()}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar artistas mejor valorados")
  }
  return res.json()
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

  const res = await authedFetch(`/api/v1/tendencias/venues/most-visited?${qs.toString()}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar salas más visitadas")
  }
  return res.json()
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

  const res = await authedFetch(`/api/v1/tendencias/genres/trending?${qs.toString()}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar géneros en tendencia")
  }
  return res.json()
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

  const res = await authedFetch(`/api/v1/tendencias/events/most-discussed?${qs.toString()}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar eventos más comentados")
  }
  return res.json()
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

  const res = await authedFetch(`/api/v1/tendencias/events/highest-sell-through?${qs.toString()}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar eventos con mejor sell-through")
  }
  return res.json()
}

// ── Administración de medios (rol ADMIN) ─────────────────────────────────────

export async function listFeedSources(): Promise<FeedSource[]> {
  const res = await authedFetch("/api/v1/tendencias/admin/feed-sources")
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar las fuentes")
  }
  return res.json()
}

export async function createFeedSource(payload: CreateFeedSourcePayload): Promise<FeedSource> {
  const res = await authedFetch("/api/v1/tendencias/admin/feed-sources", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al crear la fuente")
  }
  return res.json()
}

export async function approveFeedSource(id: string): Promise<FeedSource> {
  const res = await authedFetch(`/api/v1/tendencias/admin/feed-sources/${id}/approve`, { method: "PUT" })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al aprobar la fuente")
  }
  return res.json()
}

export async function rejectFeedSource(id: string): Promise<FeedSource> {
  const res = await authedFetch(`/api/v1/tendencias/admin/feed-sources/${id}/reject`, { method: "PUT" })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al rechazar la fuente")
  }
  return res.json()
}

export async function hideChronicle(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/tendencias/admin/chronicles/${id}/hide`, { method: "PUT" })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al ocultar la crónica")
  }
}
