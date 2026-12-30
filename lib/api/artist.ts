import { API_BASE_URL, apiError, authedFetch, request } from "./client"
import { allPages } from "./page"
import type {
  AddBandMemberPayload,
  ArtistDraftPayload,
  ArtistExploreProfile,
  ArtistSpotifyMetrics,
  BandMemberResponse,
  DocumentExpiryAlertResponse,
  EpkAssetResponse,
  EpkShareLinkResponse,
  GenerateEpkShareLinkPayload,
  PromoterArtist,
  RecentArtist,
  RosterMemberPayload,
  RosterMemberResponse,
  SavedArtist,
  SpotifyArtistSuggestion,
  TourHistoryEntry,
  TractionSnapshot,
  UpdateBandMemberDocumentPayload,
  UpdateRosterMemberPayload,
  UploadEpkAssetMeta,
} from "./types/artist"
import type { PageResponse } from "./types/page"

// Respuesta → label display (para toPromoterArtist)
const ENUM_TO_GENRE: Record<string, string> = {
  ROCK: "Rock", POP: "Pop", INDIE: "Indie", ELECTRONIC: "Electrónica",
  TECHNO: "Techno", HOUSE: "House", JAZZ: "Jazz", HIP_HOP: "Hip-Hop",
  METAL: "Metal", FLAMENCO: "Flamenco", R_AND_B: "R&B", PUNK: "Punk",
  TRAP: "Trap", REGGAETON: "Reggaeton", LATIN_JAZZ: "Latin Jazz", CLASSICAL: "Clásica",
}

interface ArtistApiResponse {
  id: string
  promoterId: string
  name: string
  origin: string
  genres: string[]
  imageUrl: string | null
  bio: string | null
  status: string
  fee: string | null
  feeMin: number | null
  feeMax: number | null
  followers: string | null
  tags: string[]
  contact: string
  instagramUrl: string | null
  spotifyUrl: string | null
  eventsPlayed: number
  avgRating: number
  createdAt: string
  spotifyLinked: boolean
  spotifyArtistId: string | null
  spotifyName: string | null
  spotifyImageUrl: string | null
  spotifyGenres: string[]
  /** Solo viene en el listado (GET /artists/me). */
  summary?: {
    nextKind: "EVENT" | "BOOKING" | null
    nextRefId: string | null
    nextTitle: string | null
    nextCity: string | null
    nextDate: string | null
    lastEventDate: string | null
    pendingDocAlerts: number
    openContracts: number
  } | null
}

function toPromoterArtist(r: ArtistApiResponse): PromoterArtist {
  return {
    id: r.id,
    name: r.name,
    imageUrl: r.imageUrl ?? r.spotifyImageUrl ?? "",
    genres: r.genres.map((g) => ENUM_TO_GENRE[g] ?? g),
    origin: r.origin,
    bio: r.bio ?? "",
    status: r.status.toLowerCase() as PromoterArtist["status"],
    fee: r.fee ?? "",
    eventsPlayed: r.eventsPlayed,
    avgRating: r.avgRating,
    followers: r.followers ?? "",
    contact: r.contact,
    socialSpotify: r.spotifyUrl ?? undefined,
    socialInstagram: r.instagramUrl ?? undefined,
    tags: r.tags,
    createdAt: r.createdAt,
    spotifyLinked: r.spotifyLinked,
    spotifyArtistId: r.spotifyArtistId ?? undefined,
    spotifyName: r.spotifyName ?? undefined,
    feeMin: r.feeMin,
    feeMax: r.feeMax,
    nextGig:
      r.summary?.nextKind && r.summary.nextDate
        ? {
            kind: r.summary.nextKind,
            refId: r.summary.nextRefId ?? "",
            title: r.summary.nextTitle ?? "",
            city: r.summary.nextCity ?? undefined,
            date: r.summary.nextDate,
          }
        : undefined,
    lastEventDate: r.summary?.lastEventDate ?? undefined,
    pendingDocAlerts: r.summary?.pendingDocAlerts ?? 0,
    openContracts: r.summary?.openContracts ?? 0,
  }
}

/** La ficha tal como la espera el backend, para crearla o sustituirla. */
function artistForm(draft: ArtistDraftPayload): FormData {
  const spotifyUrl = draft.spotifyArtistId
    ? `https://open.spotify.com/artist/${draft.spotifyArtistId}`
    : (draft.socialSpotify || null)

  const payload = {
    name: draft.name,
    origin: draft.origin,
    genres: draft.genres,          // ya son valores enum — no necesitan mapping
    bio: draft.bio,
    status: draft.status.toUpperCase(),
    fee: draft.fee || null,
    followers: draft.followers || null,
    tags: draft.tags,
    contact: draft.contact,
    instagramUrl: draft.socialInstagram || null,
    spotifyUrl,
    spotifyArtistId: draft.spotifyArtistId || null,
    spotifyName: draft.spotifyName || null,
    spotifyImageUrl: draft.spotifyImageUrl || null,
    spotifyGenres: draft.spotifyGenres?.length ? draft.spotifyGenres : null,
  }

  const formData = new FormData()
  formData.append("data", new Blob([JSON.stringify(payload)], { type: "application/json" }))
  if (draft.imageFile) formData.append("image", draft.imageFile)
  return formData
}

async function saveArtist(path: string, method: "POST" | "PUT", draft: ArtistDraftPayload, fallback: string): Promise<PromoterArtist> {
  // Sin Content-Type: el navegador pone el boundary
  const res = await authedFetch(path, { method, body: artistForm(draft) })
  if (!res.ok) throw await apiError(res, fallback)
  return toPromoterArtist(await res.json() as ArtistApiResponse)
}

export function createArtist(draft: ArtistDraftPayload): Promise<PromoterArtist> {
  return saveArtist("/api/v1/artists", "POST", draft, "Error al crear el artista")
}

/** Sustituye la ficha entera. Sin foto nueva, el artista conserva la que tenía. */
export function updateArtist(id: string, draft: ArtistDraftPayload): Promise<PromoterArtist> {
  return saveArtist(`/api/v1/artists/${id}`, "PUT", draft, "Error al guardar el artista")
}

/** Una ficha con sus valores en bruto, para editarla. */
export async function getArtist(id: string): Promise<SavedArtist> {
  const r = await request<ArtistApiResponse>(`/api/v1/artists/${id}`, "Error al cargar el artista")
  return {
    name: r.name,
    origin: r.origin,
    genres: r.genres,
    bio: r.bio ?? "",
    status: r.status.toLowerCase(),
    fee: r.fee ?? "",
    contact: r.contact,
    socialSpotify: r.spotifyUrl ?? "",
    socialInstagram: r.instagramUrl ?? "",
    followers: r.followers ?? "",
    tags: r.tags,
    spotifyArtistId: r.spotifyArtistId ?? "",
    spotifyName: r.spotifyName ?? "",
    spotifyImageUrl: r.spotifyImageUrl ?? "",
    spotifyGenres: r.spotifyGenres ?? [],
    photoUrl: r.imageUrl,
  }
}

/** Toda la cartera, por orden alfabético. */
export async function getMyArtists(): Promise<PromoterArtist[]> {
  const artists = await allPages<ArtistApiResponse>(async (page, size) => {
    return request<PageResponse<ArtistApiResponse>>(`/api/v1/artists/me?page=${page}&size=${size}`, "Error al cargar artistas")
  })
  return artists.map(toPromoterArtist)
}

/** Cambia solo el estado comercial del artista (Disponible, Negociando…). */
export async function updateArtistStatus(
  id: string,
  status: PromoterArtist["status"],
): Promise<void> {
  await request(`/api/v1/artists/${id}/status`, "Error al cambiar el estado", "PATCH", { status: status.toUpperCase() })
}

export async function deleteArtist(id: string): Promise<void> {
  await request(`/api/v1/artists/${id}`, "Error al eliminar el artista", "DELETE")
}

/** Artistas usados recientemente por la promotora — sugerencias rápidas para el selector de la ficha de venta. */
export async function getRecentArtists(): Promise<RecentArtist[]> {
  return request<RecentArtist[]>("/api/v1/promoters/me/artists/recent", "Error al cargar artistas recientes")
}

export async function searchSpotifyArtists(name: string): Promise<SpotifyArtistSuggestion[]> {
  return request<SpotifyArtistSuggestion[]>(`/api/v1/artists/spotify/search?name=${encodeURIComponent(name)}`, "Error al buscar en Spotify")
}

// ── Miembros de la banda y sus documentos ───────────────────────────────────

// ── Band members ──────────────────────────────────────────────────────────────

export async function addBandMember(
  artistId: string,
  payload: AddBandMemberPayload,
): Promise<BandMemberResponse> {
  return request<BandMemberResponse>(`/api/v1/artists/${artistId}/band-members`, "Error al añadir el miembro de banda", "POST", payload)
}

export async function getBandMembers(artistId: string): Promise<BandMemberResponse[]> {
  return request<BandMemberResponse[]>(`/api/v1/artists/${artistId}/band-members`, "Error al cargar los miembros de banda")
}

export async function updateBandMemberDocument(
  artistId: string,
  bandMemberId: string,
  payload: UpdateBandMemberDocumentPayload,
): Promise<BandMemberResponse> {
  return request<BandMemberResponse>(`/api/v1/artists/${artistId}/band-members/${bandMemberId}/documents`, "Error al actualizar el documento", "PUT", payload)
}

// ── Alertas de caducidad (promotora, no por artista) ─────────────────────────

/** Todas, leídas incluidas: primero las que están sin leer. */
export function getDocumentExpiryAlerts(): Promise<DocumentExpiryAlertResponse[]> {
  return allPages<DocumentExpiryAlertResponse>(async (page, size) => {
    return request<PageResponse<DocumentExpiryAlertResponse>>(`/api/v1/promoter/document-expiry-alerts?page=${page}&size=${size}`, "Error al cargar las alertas de documentación")
  })
}

export async function markDocumentExpiryAlertRead(
  alertId: string,
): Promise<DocumentExpiryAlertResponse> {
  return request<DocumentExpiryAlertResponse>(`/api/v1/promoter/document-expiry-alerts/${alertId}/read`, "Error al marcar la alerta como leída", "PATCH")
}

// ── Equipo y contactos ──────────────────────────────────────────────────────

export async function addRosterMember(
  artistId: string,
  payload: RosterMemberPayload,
): Promise<RosterMemberResponse> {
  return request<RosterMemberResponse>(`/api/v1/artists/${artistId}/roster`, "Error al añadir el contacto", "POST", payload)
}

export async function getRosterMembers(artistId: string): Promise<RosterMemberResponse[]> {
  return request<RosterMemberResponse[]>(`/api/v1/artists/${artistId}/roster`, "Error al cargar el equipo")
}

export async function updateRosterMember(
  artistId: string,
  rosterMemberId: string,
  payload: UpdateRosterMemberPayload,
): Promise<RosterMemberResponse> {
  return request<RosterMemberResponse>(`/api/v1/artists/${artistId}/roster/${rosterMemberId}`, "Error al actualizar el contacto", "PUT", payload)
}

export async function deactivateRosterMember(artistId: string, rosterMemberId: string): Promise<void> {
  await request(`/api/v1/artists/${artistId}/roster/${rosterMemberId}/deactivate`, "Error al desactivar el contacto", "POST")
}

// ── Dossier de prensa (EPK) ─────────────────────────────────────────────────

export async function uploadEpkAsset(
  artistId: string,
  meta: UploadEpkAssetMeta,
  file: File,
): Promise<EpkAssetResponse> {
  const formData = new FormData()
  formData.append("data", new Blob([JSON.stringify(meta)], { type: "application/json" }))
  formData.append("file", file)
  const res = await authedFetch(`/api/v1/artists/${artistId}/epk`, {
    method: "POST",
    body: formData,
  })
  if (!res.ok) {
    throw await apiError(res, "Error al subir el archivo")
  }
  return res.json()
}

export async function addEpkAssetVersion(
  artistId: string,
  epkAssetId: string,
  file: File,
): Promise<EpkAssetResponse> {
  const formData = new FormData()
  formData.append("file", file)
  const res = await authedFetch(`/api/v1/artists/${artistId}/epk/${epkAssetId}/versions`, {
    method: "POST",
    body: formData,
  })
  if (!res.ok) {
    throw await apiError(res, "Error al añadir la nueva versión")
  }
  return res.json()
}

export async function getEpkAssets(artistId: string): Promise<EpkAssetResponse[]> {
  return request<EpkAssetResponse[]>(`/api/v1/artists/${artistId}/epk`, "Error al cargar el EPK")
}

export async function archiveEpkAsset(artistId: string, epkAssetId: string): Promise<void> {
  await request(`/api/v1/artists/${artistId}/epk/${epkAssetId}/archive`, "Error al archivar el archivo", "POST")
}

export async function generateEpkShareLink(
  artistId: string,
  epkAssetId: string,
  payload: GenerateEpkShareLinkPayload,
): Promise<EpkShareLinkResponse> {
  return request<EpkShareLinkResponse>(`/api/v1/artists/${artistId}/epk/${epkAssetId}/share-link`, "Error al generar el enlace de compartición", "POST", payload)
}

export async function revokeEpkShareLink(artistId: string, shareLinkId: string): Promise<void> {
  await request(`/api/v1/artists/${artistId}/epk/share-link/${shareLinkId}/revoke`, "Error al revocar el enlace", "POST")
}

/** publicUrl viene relativo al backend (p.ej. "/api/v1/public/epk/token") — no al origen del frontend. */
export function getEpkPublicDownloadUrl(publicUrl: string): string {
  return `${API_BASE_URL}${publicUrl}`
}

// ── Presentación en Explora ─────────────────────────────────────────────────

export async function getExploreProfile(artistId: string): Promise<ArtistExploreProfile> {
  return request<ArtistExploreProfile>(`/api/v1/artists/${artistId}/explore-profile`, "No se pudo cargar el perfil de Explora")
}

export async function saveExploreProfile(
  artistId: string,
  profile: ArtistExploreProfile,
): Promise<ArtistExploreProfile> {
  return request<ArtistExploreProfile>(`/api/v1/artists/${artistId}/explore-profile`, "No se pudo guardar el perfil de Explora", "PUT", profile)
}

// ── Métricas de Spotify ─────────────────────────────────────────────────────

/**
 * Devuelve null si el artista no está vinculado a Spotify o aún no se ha
 * generado ningún snapshot (el job corre cada 3 días) — estado esperado, no error.
 */
export async function getArtistSpotifyMetrics(artistId: string): Promise<ArtistSpotifyMetrics | null> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/spotify-metrics`)
  if (res.status === 404) return null
  if (!res.ok) {
    throw await apiError(res, "Error al cargar las métricas de Spotify")
  }
  return res.json()
}

// ── Historial de gira ───────────────────────────────────────────────────────

export async function getArtistTourHistory(artistId: string): Promise<TourHistoryEntry[]> {
  return request<TourHistoryEntry[]>(`/api/v1/artists/${artistId}/tour-history`, "Error al cargar el histórico de giras")
}

// ── Tracción ────────────────────────────────────────────────────────────────

/**
 * Devuelve null si aún no se ha generado ningún snapshot para el artista
 * (el job corre cada 3 días) — es un estado esperado, no un error.
 */
export async function getArtistTraction(artistId: string): Promise<TractionSnapshot | null> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/traction`)
  if (res.status === 404) return null
  if (!res.ok) {
    throw await apiError(res, "Error al cargar la tracción del artista")
  }
  return res.json()
}
