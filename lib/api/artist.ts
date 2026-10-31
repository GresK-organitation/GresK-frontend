import { authedFetch, ApiException } from "./client"
import type { PromoterArtist } from "@/lib/mock-data"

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

export interface SpotifyArtistSuggestion {
  spotifyArtistId: string
  name: string
  imageUrl: string | null
  genres: string[]
  popularity: number
  followers: number
}

function toPromoterArtist(r: ArtistApiResponse): PromoterArtist {
  return {
    id: r.id,
    name: r.name,
    imageUrl: r.imageUrl ?? "",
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

export async function createArtist(draft: ArtistDraftPayload): Promise<PromoterArtist> {
  const spotifyUrl = draft.spotifyArtistId
    ? `https://open.spotify.com/artist/${draft.spotifyArtistId}`
    : (draft.socialSpotify || null)

  // Si no se sube fichero pero hay imagen de Spotify, enviarla como imageUrl
  const imageUrl = !draft.imageFile ? (draft.spotifyImageUrl || null) : null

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
    imageUrl,
    spotifyArtistId: draft.spotifyArtistId || null,
    spotifyName: draft.spotifyName || null,
    spotifyImageUrl: draft.spotifyImageUrl || null,
    spotifyGenres: draft.spotifyGenres?.length ? draft.spotifyGenres : null,
  }

  const formData = new FormData()
  formData.append(
    "data",
    new Blob([JSON.stringify(payload)], { type: "application/json" })
  )
  if (draft.imageFile) {
    formData.append("image", draft.imageFile)
  }

  const res = await authedFetch("/api/v1/artists", {
    method: "POST",
    body: formData,
    // Content-Type NO se establece — el browser añade el boundary correcto automáticamente
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al crear el artista")
  }

  const data = await res.json() as ArtistApiResponse
  return toPromoterArtist(data)
}

export async function getMyArtists(): Promise<PromoterArtist[]> {
  const res = await authedFetch("/api/v1/artists/me")

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar artistas")
  }

  const data = await res.json() as ArtistApiResponse[]
  return data.map(toPromoterArtist)
}

/** Cambia solo el estado comercial del artista (Disponible, Negociando…). */
export async function updateArtistStatus(
  id: string,
  status: PromoterArtist["status"],
): Promise<void> {
  const res = await authedFetch(`/api/v1/artists/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: status.toUpperCase() }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cambiar el estado")
  }
}

export async function deleteArtist(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/artists/${id}`, { method: "DELETE" })

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al eliminar el artista")
  }
}

export interface RecentArtist {
  id: string
  name: string
  imageUrl: string | null
}

/** Artistas usados recientemente por la promotora — sugerencias rápidas para el selector de la ficha de venta. */
export async function getRecentArtists(): Promise<RecentArtist[]> {
  const res = await authedFetch("/api/v1/promoters/me/artists/recent")

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar artistas recientes")
  }

  return res.json() as Promise<RecentArtist[]>
}

export async function searchSpotifyArtists(name: string): Promise<SpotifyArtistSuggestion[]> {
  const res = await authedFetch(
    `/api/v1/artists/spotify/search?name=${encodeURIComponent(name)}`
  )

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al buscar en Spotify")
  }

  return res.json() as Promise<SpotifyArtistSuggestion[]>
}
