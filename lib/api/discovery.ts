import { authedFetch, ApiException } from "./client"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type MusicGenre =
  | "ROCK" | "POP" | "TECHNO" | "REGGAETON" | "HIP_HOP" | "HOUSE" | "INDIE"
  | "METAL" | "TRAP" | "JAZZ" | "CLASSICAL" | "FLAMENCO" | "R_AND_B" | "PUNK"
  | "LATIN_JAZZ" | "ELECTRONIC" | "SURPRISE"

export type SizeTier = "NO_SPOTIFY" | "MICRO" | "SMALL" | "EMERGING" | "GROWING" | "ESTABLISHED"
export type LiveFilter = "THIS_WEEK" | "THIS_MONTH" | "IN_MY_CITY" | "EVER"
export type DiscoverySort = "GRESK_SCORE" | "SMALLEST" | "MOST_RECENT" | "EARLIEST_DISCOVERY" | "FEED"
export type NearbyDateRange = "TODAY" | "THIS_WEEKEND" | "THIS_WEEK"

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

// ── Response shapes ────────────────────────────────────────────────────────────

export interface DiscoveryArtistSummaryResponse {
  artistId: string
  name: string
  origin: string
  genres: string[]
  imageAssetId: string | null
  sizeTier: SizeTier
  spotifyPopularity: number | null
  greskScore: number
  avgRating: number
  greskReviewCount: number
  greskDemandCount: number
  hasUpcomingEvents: boolean
  nextEventDate: string | null
  nextEventCity: string | null
  /** Opcionales: un backend anterior a la presencia en Explora no los envía. */
  city?: string | null
  styleTags?: string[]
  soundsLike?: string[]
  spotifyUrl?: string | null
  spotifyImageUrl?: string | null
}

export interface DiscoveryNextEvent {
  eventId: string
  title: string
  eventDate: string
  city: string
  venue: string
}

export interface ArtistDiscoveryDetailResponse {
  artistId: string
  name: string
  origin: string
  genres: string[]
  imageAssetId: string | null
  bio: string | null
  avgRating: number
  spotifyUrl: string | null
  bandcampUrl: string | null
  sizeTier: SizeTier
  spotifyPopularity: number | null
  greskScore: number
  greskReviewCount: number
  greskDemandCount: number
  greskVerifiedAttendees: number
  knownByCount: number
  nextEvent: DiscoveryNextEvent | null
  /** Opcionales: un backend anterior a este cambio no los envía. */
  ratingBreakdown?: ArtistRatingBreakdown
  pastEvents?: ArtistPastEvent[]
}

export interface ArtistRatingBreakdown {
  reviewCount: number
  avgArtist: number
  avgSound: number
  avgAmbience: number
  avgVenue: number
  avgSetlist: number
  avgOverall: number
}

export interface ArtistPastEvent {
  eventId: string
  title: string
  eventDate: string
  city: string
  venue: string
  /** null si nadie ha reseñado ese evento. */
  avgOverallRating: number | null
  reviewCount: number
}

export interface ArtistConnection {
  artistId: string
  name: string
  imageAssetId: string | null
  coReviewCount: number
}

export interface DiscoveryPageResponse<T> {
  content: T[]
  totalElements: number
  page: number
  size: number
  totalPages: number
}

export interface NearbyLinkedTrack {
  trackTitle: string
  previewUrl: string | null
  playable: boolean
}

export interface NearbyArtistResult {
  artistId: string
  artistName: string
  imageAssetId: string | null
  sizeTier: SizeTier
  eventId: string
  eventTitle: string
  venueName: string
  eventDate: string
  price: number | null
  distanceMeters: number
  linkedTrack: NearbyLinkedTrack
}

export interface NearbyArtistsResponse {
  results: NearbyArtistResult[]
  filtersWereWidened: boolean
}

// ── Request shapes ────────────────────────────────────────────────────────────

export interface DiscoveryArtistFilters {
  name?: string
  sizeTiers?: SizeTier[]
  city?: string
  country?: string
  genres?: MusicGenre[]
  excludeGenres?: MusicGenre[]
  liveFilter?: LiveFilter
  myCity?: string
  onlyWithReviews?: boolean
  onlyWithDemandInMyCity?: boolean
  onlyNewOnPlatform?: boolean
  onlyWithMusicBrainz?: boolean
  sort?: DiscoverySort
  page?: number
  size?: number
}

export interface NearbyArtistFilters {
  lat: number
  lng: number
  radiusMeters?: number
  listenerTiers?: SizeTier[]
  genres?: MusicGenre[]
  maxPriceEur?: number
  dateRange?: NearbyDateRange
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
): Promise<DiscoveryPageResponse<DiscoveryArtistSummaryResponse>> {
  const res = await authedFetch(`/api/v1/discovery/artists?${buildDiscoveryQuery(filters)}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar los artistas")
  }
  return res.json()
}

export async function getArtistDiscoveryDetail(artistId: string): Promise<ArtistDiscoveryDetailResponse> {
  const res = await authedFetch(`/api/v1/discovery/artists/${artistId}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Artista no encontrado")
  }
  return res.json()
}

/** @deprecated Usa voteBringThem/removeBringThemVote (módulo bring-them) — dan contadores agregados en la misma respuesta. */
export async function toggleArtistDemand(artistId: string): Promise<{ active: boolean }> {
  const res = await authedFetch(`/api/v1/discovery/artists/${artistId}/demand`, { method: "POST" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al registrar la demanda")
  }
  return res.json()
}

// ── Bring Them ("tráelo a mi ciudad") ──────────────────────────────────────────

export type BringThemVoteSource =
  | "ARTIST_PROFILE" | "DISCOVERY_LIST" | "HEATMAP" | "SHARED_LINK" | "UNKNOWN"

export interface BringThemVoteResponse {
  active: boolean
  totalActive: number
  myCityActiveCount: number
  cityDisplayName: string
}

export interface BringThemHeatmapCell {
  citySlug: string
  displayName: string
  countryCode: string
  latitude: number
  longitude: number
  activeCount: number
  recentCount: number
  intensity: number
  nextThreshold: number | null
  votesToNextThreshold: number | null
}

export interface BringThemHeatmapResponse {
  artistId: string
  totalActive: number
  windowDays: number
  cells: BringThemHeatmapCell[]
  unresolvedCityCount: number
  topUnresolvedSlugs: string[]
}

export interface BringThemSummaryResponse {
  artistId: string
  totalActive: number
}

export interface BringThemMeResponse {
  demandedByMe: boolean
  myCitySlug: string | null
  myCityActiveCount: number | null
  myCityRank: number | null
}

export interface BringThemHeatmapFilters {
  windowDays?: number
  minVotesPerCell?: number
  limit?: number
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
    const err = await res.json().catch(() => ({})) as { error?: string }
    if (res.status === 429) throw new ApiException(429, err.error ?? "Has alcanzado el límite diario de votos")
    if (res.status === 409) throw new ApiException(409, err.error ?? "Este artista ya no es elegible para Bring Them")
    throw new ApiException(res.status, err.error ?? "Error al votar por el artista")
  }
  return res.json()
}

/** Retira el voto "tráelo a mi ciudad". Requiere sesión. */
export async function removeBringThemVote(artistId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/discovery/bring-them/artists/${artistId}/votes`, { method: "DELETE" })
  if (!res.ok && res.status !== 204) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al retirar el voto")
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
  const res = await authedFetch(`/api/v1/discovery/bring-them/artists/${artistId}/heatmap${query ? `?${query}` : ""}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar el mapa de demanda")
  }
  return res.json()
}

/** Total de votos activos de un artista. Público, sin sesión. */
export async function getBringThemSummary(artistId: string): Promise<BringThemSummaryResponse> {
  const res = await authedFetch(`/api/v1/discovery/bring-them/artists/${artistId}/summary`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar la demanda del artista")
  }
  return res.json()
}

/** Estado del voto del usuario actual sobre un artista. Requiere sesión. */
export async function getBringThemMe(artistId: string): Promise<BringThemMeResponse> {
  const res = await authedFetch(`/api/v1/discovery/bring-them/artists/${artistId}/me`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar tu voto")
  }
  return res.json()
}

export async function getArtistConnections(artistId: string): Promise<ArtistConnection[]> {
  const res = await authedFetch(`/api/v1/discovery/artists/${artistId}/connections`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar conexiones")
  }
  return res.json()
}

export async function getBeforeAnyone(
  page = 0,
  size = 20,
): Promise<DiscoveryPageResponse<DiscoveryArtistSummaryResponse>> {
  const res = await authedFetch(`/api/v1/discovery/before-anyone?page=${page}&size=${size}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar novedades")
  }
  return res.json()
}

export async function getSurpriseMe(): Promise<DiscoveryPageResponse<DiscoveryArtistSummaryResponse>> {
  const res = await authedFetch("/api/v1/discovery/surprise-me")
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al generar la sorpresa")
  }
  return res.json()
}

// Sin paginación — pensado para radios pequeños. Si el volumen crece habrá que
// pedir paginación al backend.
export async function getNearbyArtists(filters: NearbyArtistFilters): Promise<NearbyArtistsResponse> {
  const res = await authedFetch(`/api/v1/discovery/proximity/nearby?${buildNearbyQuery(filters)}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al buscar artistas cerca de ti")
  }
  return res.json()
}
