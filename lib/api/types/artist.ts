export type ArtistStatus = "confirmed" | "negotiating" | "available" | "inactive"

export interface ArtistNextGig {
  kind: "EVENT" | "BOOKING"
  refId: string
  title: string
  city?: string
  /** Fecha ISO */
  date: string
}

export interface PromoterArtist {
  id: string
  name: string
  imageUrl: string
  genres: string[]
  origin: string
  bio: string
  status: ArtistStatus
  fee: string        // caché aproximado
  eventsPlayed: number
  avgRating: number
  followers: string  // seguidores en redes
  contact: string    // email o manager
  socialSpotify?: string
  socialInstagram?: string
  tags: string[]     // etiquetas libres
  /** Caché en euros (lectura numérica de `fee`); null si el texto no contiene cifras. */
  feeMin?: number | null
  feeMax?: number | null
  /** Próximo bolo con la promotora (evento o booking activo). */
  nextGig?: ArtistNextGig
  /** Fecha ISO del último bolo ya celebrado. */
  lastEventDate?: string
  /** Alertas de documentos por caducar sin leer. */
  pendingDocAlerts?: number
  /** Contratos vinculados que aún no están firmados. */
  openContracts?: number
  createdAt: string
  spotifyLinked?: boolean
  spotifyArtistId?: string
  spotifyName?: string
}

export interface SpotifyArtistSuggestion {
  spotifyArtistId: string
  name: string
  imageUrl: string | null
  genres: string[]
  popularity: number
  followers: number
}

export interface ArtistDraftPayload {
  name: string
  origin: string
  genres: string[]       // enum values: "ROCK", "INDIE", …
  bio: string
  status: string
  fee: string
  contact: string
  socialSpotify: string
  socialInstagram: string
  followers: string
  imageFile: File | null
  tags: string[]
  spotifyArtistId?: string
  spotifyName?: string
  spotifyImageUrl?: string
  spotifyGenres?: string[]
}

/** La ficha guardada de un artista, para editarla. */
export interface SavedArtist extends Required<Omit<ArtistDraftPayload, "imageFile">> {
  /** La foto subida; la de Spotify va aparte. */
  photoUrl: string | null
}

export interface RecentArtist {
  id: string
  name: string
  imageUrl: string | null
}

// ── Miembros de la banda y sus documentos ───────────────────────────────────

export type DocumentType = "NATIONAL_ID" | "PASSPORT" | "WORK_VISA" | "RESIDENCE_PERMIT"

export interface BandMemberDocument {
  documentType: DocumentType
  documentNumber: string
  issuingCountry: string
  /** null si no caduca. */
  expiryDate: string | null
}

export interface BandMemberResponse {
  id: string
  artistId: string
  name: string
  /** null si no se ha indicado. */
  roleInBand: string | null
  active: boolean
  documents: BandMemberDocument[]
}

export interface DocumentExpiryAlertResponse {
  id: string
  artistId: string
  artistName: string
  bandMemberId: string
  bandMemberName: string
  documentType: DocumentType
  expiryDate: string
  message: string
  read: boolean
  createdAt: string
}

export interface AddBandMemberPayload {
  name: string
  roleInBand?: string
}

export interface UpdateBandMemberDocumentPayload {
  documentType: DocumentType
  documentNumber: string
  issuingCountry: string
  expiryDate: string
}

// ── Equipo y contactos ──────────────────────────────────────────────────────

export type RosterRole =
  | "BOOKING_AGENT"
  | "MANAGEMENT"
  | "TOUR_MANAGER"
  | "PR"
  | "LEGAL"
  | "OTHER"

export interface RosterMemberResponse {
  id: string
  artistId: string
  name: string
  role: RosterRole
  phone: string
  email: string | null
  billingLegalName: string | null
  billingTaxId: string | null
  billingAddress: string | null
  billingIban: string | null
  primary: boolean
  active: boolean
}

export interface RosterMemberPayload {
  name: string
  role: RosterRole
  phone: string
  email?: string
  billingLegalName?: string
  billingTaxId?: string
  billingAddress?: string
  billingIban?: string
  primary: boolean
}

export interface UpdateRosterMemberPayload extends RosterMemberPayload {
  active: boolean
}

// ── Dossier de prensa (EPK) ─────────────────────────────────────────────────

export type EpkAssetType = "DOSSIER" | "LOGO_VECTOR" | "PRESS_PHOTO" | "RIDER"

export interface EpkAssetVersion {
  versionNumber: number
  downloadUrl: string
  fileName: string
  mimeType: string
  fileSizeBytes: number
  uploadedByUserId: string
  uploadedAt: string
}

export interface EpkAssetResponse {
  id: string
  artistId: string
  promoterId: string
  type: EpkAssetType
  label: string
  archived: boolean
  versions: EpkAssetVersion[]
  createdAt: string
  updatedAt: string
}

export interface EpkShareLinkResponse {
  id: string
  epkAssetId: string
  versionNumber: number
  token: string
  publicUrl: string
  expiresAt: string
  maxDownloads: number | null
  downloadCount: number
  revoked: boolean
  createdAt: string
}

export interface UploadEpkAssetMeta {
  type: EpkAssetType
  label: string
}

export interface GenerateEpkShareLinkPayload {
  versionNumber?: number
  expiresInHours: number
  maxDownloads?: number
}

// ── Presentación en Explora ─────────────────────────────────────────────────

/** Cómo se presenta un artista en Explora. Lo edita su promotora; es información pública. */
export interface ArtistExploreProfile {
  visible: boolean
  city: string | null
  styleTags: string[]
  soundsLike: string[]
}

// ── Métricas de Spotify ─────────────────────────────────────────────────────

export interface ArtistSpotifyMetrics {
  artistId: string
  snapshotDate: string
  spotifyPopularity: number | null
  spotifyFollowers: number | null
  lastReleaseDate: string | null
  totalReleases: number | null
  createdAt: string
}

// ── Historial de gira ───────────────────────────────────────────────────────

export interface TourHistoryEntry {
  eventId: string
  eventTitle: string
  eventDate: string
  city: string
  venue: string
  capacity: number
  ticketsSold: number
  /** Lo pagado por las entradas; null, igual que su moneda, si el evento no tiene precio. */
  grossRevenue: number | null
  revenueCurrency: string | null
  feePaid: number | null
  feeCurrency: string | null
  /** Entradas menos caché, sin costes de producción; null si falta alguno o están en monedas distintas. */
  estimatedMargin: number | null
  /** Estado del contrato, o NO_CONTRACT. */
  contractStatus: string
}

// ── Tracción ────────────────────────────────────────────────────────────────

export interface TractionSnapshot {
  artistId: string
  snapshotDate: string
  bandsintownFollowers: number | null
  bandsintownUpcomingShows: number | null
  geographicTraction: unknown[]
  createdAt: string
}
