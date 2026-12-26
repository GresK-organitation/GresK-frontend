import { apiError, authedFetch, request } from "./client"
import type {
  ArtistDiscoveryDetailResponse,
  BringThemHeatmapFilters,
  BringThemHeatmapResponse,
  BringThemMeResponse,
  BringThemSummaryResponse,
  BringThemVoteResponse,
  BringThemVoteSource,
  DiscoveryArtistFilters,
  DiscoveryArtistSummaryResponse,
  MusicGenre,
  NearbyArtistFilters,
  NearbyArtistsResponse,
  NearbyDateRange,
  SizeTier,
} from "./types/discovery"
import type { PageResponse } from "./types/page"

export const NEARBY_DATE_RANGE_LABELS: Record<NearbyDateRange, string> = {
  TODAY: "Hoy",
  THIS_WEEKEND: "Este finde",
  THIS_WEEK: "Esta semana",
}

export const NEARBY_RADIUS_OPTIONS = [1000, 3000, 5000] as const

// Etiquetas ES para chips de filtro. SURPRISE no es un género real del artista,
// es el valor comodín usado solo como opción de filtro ("cualquier género").
export const GENRE_LABELS: Record<MusicGenre, string> = {
  ROCK: "Rock", POP: "Pop", TECHNO: "Techno", REGGAETON: "Reggaeton",
  HIP_HOP: "Hip-Hop", HOUSE: "House", INDIE: "Indie", METAL: "Metal",
  TRAP: "Trap", JAZZ: "Jazz", CLASSICAL: "Clásica", FLAMENCO: "Flamenco",
  R_AND_B: "R&B", PUNK: "Punk", LATIN_JAZZ: "Latin Jazz", ELECTRONIC: "Electrónica",
  SURPRISE: "Cualquiera / Sorpréndeme",
}

export const SIZE_TIER_LABELS: Record<SizeTier, string> = {
  NO_SPOTIFY: "Sin Spotify",
  MICRO: "Micro",
  SMALL: "Pequeño",
  EMERGING: "Emergente",
  GROWING: "En crecimiento",
  ESTABLISHED: "Consolidado",
}

function buildNearbyQuery(filters: NearbyArtistFilters): string {
  const qs = new URLSearchParams()
  qs.set("lat", String(filters.lat))
  qs.set("lng", String(filters.lng))
  if (filters.radiusMeters) qs.set("radiusMeters", String(filters.radiusMeters))
  filters.listenerTiers?.forEach((v) => qs.append("listenerTiers", v))
  filters.genres?.forEach((v) => qs.append("genres", v))
  if (filters.maxPriceEur != null) qs.set("maxPriceEur", String(filters.maxPriceEur))
  if (filters.dateRange) qs.set("dateRange", filters.dateRange)
  return qs.toString()
}

function buildDiscoveryQuery(filters: DiscoveryArtistFilters): string {
  const qs = new URLSearchParams()
  if (filters.name) qs.set("name", filters.name)
  filters.sizeTiers?.forEach((v) => qs.append("sizeTiers", v))
  filters.genres?.forEach((v) => qs.append("genres", v))
  filters.excludeGenres?.forEach((v) => qs.append("excludeGenres", v))
  if (filters.city) qs.set("city", filters.city)
  if (filters.country) qs.set("country", filters.country)
  if (filters.liveFilter) qs.set("liveFilter", filters.liveFilter)
  if (filters.myCity) qs.set("myCity", filters.myCity)
  if (filters.onlyWithReviews) qs.set("onlyWithReviews", "true")
  if (filters.onlyWithDemandInMyCity) qs.set("onlyWithDemandInMyCity", "true")
  if (filters.onlyNewOnPlatform) qs.set("onlyNewOnPlatform", "true")
  if (filters.onlyWithMusicBrainz) qs.set("onlyWithMusicBrainz", "true")
  qs.set("sort", filters.sort ?? "GRESK_SCORE")
  qs.set("page", String(filters.page ?? 0))
  qs.set("size", String(filters.size ?? 20))
  return qs.toString()
}

// ── API functions ─────────────────────────────────────────────────────────────

export async function getDiscoveryArtists(
  filters: DiscoveryArtistFilters = {},
): Promise<PageResponse<DiscoveryArtistSummaryResponse>> {
  return request<PageResponse<DiscoveryArtistSummaryResponse>>(`/api/v1/discovery/artists?${buildDiscoveryQuery(filters)}`, "Error al cargar los artistas")
}

export async function getArtistDiscoveryDetail(artistId: string): Promise<ArtistDiscoveryDetailResponse> {
  return request<ArtistDiscoveryDetailResponse>(`/api/v1/discovery/artists/${artistId}`, "Artista no encontrado")
}

/** Vota/reactiva "tráelo a mi ciudad" para un artista. Requiere sesión. */
export async function voteBringThem(
  artistId: string,
  source: BringThemVoteSource = "ARTIST_PROFILE",
): Promise<BringThemVoteResponse> {
  const res = await authedFetch(`/api/v1/discovery/bring-them/artists/${artistId}/votes`, {
    method: "POST",
    body: JSON.stringify({ source }),
  })
  if (!res.ok) {
    if (res.status === 429) throw await apiError(res, "Has alcanzado el límite diario de votos")
    if (res.status === 409) throw await apiError(res, "Este artista ya no es elegible para Bring Them")
    throw await apiError(res, "Error al votar por el artista")
  }
  return res.json()
}

/** Retira el voto "tráelo a mi ciudad". Requiere sesión. */
export async function removeBringThemVote(artistId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/discovery/bring-them/artists/${artistId}/votes`, { method: "DELETE" })
  if (!res.ok && res.status !== 204) {
    throw await apiError(res, "Error al retirar el voto")
  }
}

/** Mapa de demanda por ciudad de un artista. Público, sin sesión. */
export async function getBringThemHeatmap(
  artistId: string,
  filters: BringThemHeatmapFilters = {},
): Promise<BringThemHeatmapResponse> {
  const qs = new URLSearchParams()
  if (filters.windowDays != null) qs.set("windowDays", String(filters.windowDays))
  if (filters.minVotesPerCell != null) qs.set("minVotesPerCell", String(filters.minVotesPerCell))
  if (filters.limit != null) qs.set("limit", String(filters.limit))
  const query = qs.toString()
  return request<BringThemHeatmapResponse>(`/api/v1/discovery/bring-them/artists/${artistId}/heatmap${query ? `?${query}` : ""}`, "Error al cargar el mapa de demanda")
}

/** Total de votos activos de un artista. Público, sin sesión. */
export async function getBringThemSummary(artistId: string): Promise<BringThemSummaryResponse> {
  return request<BringThemSummaryResponse>(`/api/v1/discovery/bring-them/artists/${artistId}/summary`, "Error al cargar la demanda del artista")
}

/** Estado del voto del usuario actual sobre un artista. Requiere sesión. */
export async function getBringThemMe(artistId: string): Promise<BringThemMeResponse> {
  return request<BringThemMeResponse>(`/api/v1/discovery/bring-them/artists/${artistId}/me`, "Error al cargar tu voto")
}

/** Sin paginación: el backend devuelve los 100 conciertos más cercanos como mucho. */
export async function getNearbyArtists(filters: NearbyArtistFilters): Promise<NearbyArtistsResponse> {
  return request<NearbyArtistsResponse>(`/api/v1/discovery/proximity/nearby?${buildNearbyQuery(filters)}`, "Error al buscar artistas cerca de ti")
}
