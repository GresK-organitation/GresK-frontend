export type MusicGenre =
  | "ROCK" | "POP" | "TECHNO" | "REGGAETON" | "HIP_HOP" | "HOUSE" | "INDIE"
  | "METAL" | "TRAP" | "JAZZ" | "CLASSICAL" | "FLAMENCO" | "R_AND_B" | "PUNK"
  | "LATIN_JAZZ" | "ELECTRONIC" | "SURPRISE"

export type SizeTier = "NO_SPOTIFY" | "MICRO" | "SMALL" | "EMERGING" | "GROWING" | "ESTABLISHED"

export type LiveFilter = "THIS_WEEK" | "THIS_MONTH" | "IN_MY_CITY" | "EVER"

export type DiscoverySort = "GRESK_SCORE" | "SMALLEST" | "MOST_RECENT" | "EARLIEST_DISCOVERY" | "FEED"

export type NearbyDateRange = "TODAY" | "THIS_WEEKEND" | "THIS_WEEK"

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
