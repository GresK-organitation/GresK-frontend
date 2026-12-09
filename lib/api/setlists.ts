import { authedFetch, ApiException } from "./client"

// ── Tipos ────────────────────────────────────────────────────────────────────

export interface SetlistSong {
  songId:               string
  artist:               string
  track:                string
  spotifyTrackId:       string | null
  proposedBy:           string
  upvotes:              number
  upvotedByCurrentUser: boolean
}

export interface SetlistResponse {
  eventId: string
  status:  "DRAFT" | "CONFIRMED"
  songs:   SetlistSong[]
}

export interface ProposeSongPayload {
  artist:         string
  track:          string
  spotifyTrackId?: string
}

// ── Llamadas ─────────────────────────────────────────────────────────────────

export async function getSetlist(eventId: string): Promise<SetlistResponse> {
  const res = await authedFetch(`/api/v1/setlists/events/${eventId}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar el setlist")
  }
  return res.json()
}

export async function proposeSong(
  eventId: string,
  payload: ProposeSongPayload
): Promise<SetlistResponse> {
  const res = await authedFetch(`/api/v1/setlists/events/${eventId}/songs`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al proponer la canción")
  }
  return res.json()
}

export async function upvoteSong(eventId: string, songId: string): Promise<SetlistResponse> {
  const res = await authedFetch(`/api/v1/setlists/events/${eventId}/songs/${songId}/upvotes`, {
    method: "POST",
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al votar la canción")
  }
  return res.json()
}

export async function confirmSetlist(eventId: string): Promise<SetlistResponse> {
  const res = await authedFetch(`/api/v1/setlists/events/${eventId}/confirm`, {
    method: "POST",
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al confirmar el setlist")
  }
  return res.json()
}
