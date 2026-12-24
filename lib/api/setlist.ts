import { request } from "./client"
import type { ProposeSongPayload, SetlistResponse } from "./types/setlist"

// ── Llamadas ─────────────────────────────────────────────────────────────────

export async function getSetlist(eventId: string): Promise<SetlistResponse> {
  return request<SetlistResponse>(`/api/v1/setlists/events/${eventId}`, "Error al cargar el setlist")
}

export async function proposeSong(
  eventId: string,
  payload: ProposeSongPayload
): Promise<SetlistResponse> {
  return request<SetlistResponse>(`/api/v1/setlists/events/${eventId}/songs`, "Error al proponer la canción", "POST", payload)
}

export async function upvoteSong(eventId: string, songId: string): Promise<SetlistResponse> {
  return request<SetlistResponse>(`/api/v1/setlists/events/${eventId}/songs/${songId}/upvotes`, "Error al votar la canción", "POST")
}

export async function confirmSetlist(eventId: string): Promise<SetlistResponse> {
  return request<SetlistResponse>(`/api/v1/setlists/events/${eventId}/confirm`, "Error al confirmar el setlist", "POST")
}
