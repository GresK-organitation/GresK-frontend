import { apiError, authedFetch, request } from "./client"
import type {
  BulkCreateJournalEntriesRequest,
  BulkImportResponse,
  CreateJournalEntryRequest,
  FollowingJournalEntry,
  JournalEntryFilters,
  JournalEntryResponse,
  MediaType,
  MusicGenre,
  RatingTemplateResponse,
  ReportedJournalEntry,
  UpdateJournalEntryRequest,
} from "./types/journal"
import type { PageResponse } from "./types/page"

export async function createJournalEntry(
  payload: CreateJournalEntryRequest,
): Promise<JournalEntryResponse> {
  return request<JournalEntryResponse>("/api/v1/journal/entries", "Error al crear la entrada de diario", "POST", payload)
}

export async function bulkCreateJournalEntries(
  payload: BulkCreateJournalEntriesRequest,
): Promise<BulkImportResponse> {
  return request<BulkImportResponse>("/api/v1/journal/entries/bulk", "Error al importar el historial", "POST", payload)
}

export async function updateJournalEntry(
  id: string,
  payload: UpdateJournalEntryRequest,
): Promise<JournalEntryResponse> {
  return request<JournalEntryResponse>(`/api/v1/journal/entries/${id}`, "Error al actualizar la entrada", "PUT", payload)
}

export async function deleteJournalEntry(id: string): Promise<void> {
  await request(`/api/v1/journal/entries/${id}`, "Error al borrar la entrada", "DELETE")
}

export async function getJournalEntry(id: string): Promise<JournalEntryResponse> {
  return request<JournalEntryResponse>(`/api/v1/journal/entries/${id}`, "Entrada no encontrada")
}

// Nota: a diferencia de lib/api/events.ts (que devuelve solo `.content`), aquí devolvemos
// la página completa porque la UI de listado necesita el total.
export async function getMyJournalEntries(
  filters: JournalEntryFilters = {},
): Promise<PageResponse<JournalEntryResponse>> {
  const qs = new URLSearchParams()
  qs.set("page", String(filters.page ?? 0))
  qs.set("size", String(filters.size ?? 20))
  if (filters.artistId) qs.set("artistId", filters.artistId)
  if (filters.genre) qs.set("genre", filters.genre)
  if (filters.dateFrom) qs.set("dateFrom", filters.dateFrom)
  if (filters.dateTo) qs.set("dateTo", filters.dateTo)

  return request<PageResponse<JournalEntryResponse>>(`/api/v1/journal/entries/mine?${qs.toString()}`, "Error al cargar el diario")
}

export async function uploadJournalMedia(
  entryId: string,
  mediaType: MediaType,
  file: File,
  durationSeconds?: number,
): Promise<JournalEntryResponse> {
  const formData = new FormData()
  formData.append("mediaType", mediaType)
  formData.append("file", file)
  if (durationSeconds != null) formData.append("durationSeconds", String(durationSeconds))

  const res = await authedFetch(`/api/v1/journal/entries/${entryId}/media?mediaType=${mediaType}`, {
    method: "POST",
    body: formData,
  })
  if (!res.ok) {
    throw await apiError(res, "Error al subir el adjunto")
  }
  return res.json()
}

export async function deleteJournalMedia(entryId: string, mediaId: string): Promise<void> {
  await request(`/api/v1/journal/entries/${entryId}/media/${mediaId}`, "Error al borrar el adjunto", "DELETE")
}

export async function getRatingTemplates(genre?: MusicGenre): Promise<RatingTemplateResponse> {
  const qs = genre ? `?genre=${genre}` : ""
  return request<RatingTemplateResponse>(`/api/v1/journal/rating-templates${qs}`, "Error al cargar las sugerencias")
}

export async function getFollowingJournal(): Promise<FollowingJournalEntry[]> {
  return request<FollowingJournalEntry[]>("/api/v1/journal/following", "No se pudieron cargar las fotos de tu gente")
}

/** Fotos y vídeos de un concierto: los tuyos y los que comparte la gente que sigues. */
export async function getEventJournal(eventId: string): Promise<FollowingJournalEntry[]> {
  return request<FollowingJournalEntry[]>(`/api/v1/journal/events/${eventId}`, "Error al cargar las fotos del concierto")
}

export async function reportJournalEntry(entryId: string): Promise<void> {
  await request(`/api/v1/journal/entries/${entryId}/reports`, "No se pudo enviar el reporte", "POST")
}

export async function getJournalReports(page = 0, size = 20): Promise<PageResponse<ReportedJournalEntry>> {
  return request<PageResponse<ReportedJournalEntry>>(`/api/v1/admin/journal-reports?page=${page}&size=${size}`, "No se pudieron cargar los reportes")
}

export async function resolveJournalReport(entryId: string, action: "remove" | "dismiss"): Promise<void> {
  await request(`/api/v1/admin/journal-reports/${entryId}/${action}`, "No se pudo resolver el reporte", "POST")
}
