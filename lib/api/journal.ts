import { authedFetch, ApiException } from "./client"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type DatePrecision = "EXACT_DATE" | "MONTH" | "YEAR"
export type JournalVisibility = "PRIVATE" | "PUBLIC"
export type MediaType = "PHOTO" | "VIDEO"
export type MusicGenre =
  | "ROCK" | "POP" | "TECHNO" | "REGGAETON" | "HIP_HOP" | "HOUSE" | "INDIE" | "METAL"
  | "TRAP" | "JAZZ" | "CLASSICAL" | "FLAMENCO" | "R_AND_B" | "PUNK" | "LATIN_JAZZ"
  | "ELECTRONIC" | "SURPRISE"

// ── Value objects ─────────────────────────────────────────────────────────────

export interface JournalCriterion {
  label: string
  value: number
}

export interface JournalMedia {
  mediaId: string
  mediaType: MediaType
  url: string
  displayOrder: number
  durationSeconds: number | null
}

// Paginación propia del módulo — el backend de Journal/Lists usa nombres de campo
// distintos de lib/api/events.ts (totalElements/totalPages en vez de total).
export interface JournalPageResponse<T> {
  content: T[]
  totalElements: number
  page: number
  size: number
  totalPages: number
}

// ── Response shapes ───────────────────────────────────────────────────────────

export interface JournalEntryResponse {
  entryId: string
  userId: string
  artistName: string | null
  artistId: string | null
  date: string
  datePrecision: DatePrecision
  venueName: string | null
  city: string | null
  eventId: string | null
  notes: string | null
  criteria: JournalCriterion[]
  media: JournalMedia[]
  genre: MusicGenre | null
  visibility: JournalVisibility
  source: "MANUAL" | "BULK_IMPORT"
  createdAt: string
  updatedAt: string
}

export interface RatingTemplateResponse {
  suggestions: string[]
}

export interface BulkImportResponse {
  created: JournalEntryResponse[]
  failures: { index: number; reason: string }[]
}

// ── Request shapes ────────────────────────────────────────────────────────────

export interface CreateJournalEntryRequest {
  artistName?: string | null
  artistId?: string | null
  date: string
  datePrecision: DatePrecision
  venueName?: string | null
  city?: string | null
  eventId?: string | null
  notes?: string | null
  criteria?: JournalCriterion[]
  genre?: MusicGenre | null
  visibility?: JournalVisibility
}

export interface UpdateJournalEntryRequest extends CreateJournalEntryRequest {
  visibility: JournalVisibility
}

export interface BulkCreateJournalEntriesRequest {
  entries: CreateJournalEntryRequest[]
}

export interface JournalEntryFilters {
  artistId?: string
  genre?: MusicGenre
  dateFrom?: string
  dateTo?: string
  page?: number
  size?: number
}

// ── API functions ─────────────────────────────────────────────────────────────

export async function createJournalEntry(
  payload: CreateJournalEntryRequest,
): Promise<JournalEntryResponse> {
  const res = await authedFetch("/api/v1/journal/entries", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al crear la entrada de diario")
  }
  return res.json()
}

export async function bulkCreateJournalEntries(
  payload: BulkCreateJournalEntriesRequest,
): Promise<BulkImportResponse> {
  const res = await authedFetch("/api/v1/journal/entries/bulk", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  // El backend siempre responde 201 aunque haya fallos parciales — solo lanzamos
  // excepción ante un fallo real de la petición (4xx/5xx distinto del propio 201).
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al importar el historial")
  }
  return res.json()
}

export async function updateJournalEntry(
  id: string,
  payload: UpdateJournalEntryRequest,
): Promise<JournalEntryResponse> {
  const res = await authedFetch(`/api/v1/journal/entries/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al actualizar la entrada")
  }
  return res.json()
}

export async function deleteJournalEntry(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/journal/entries/${id}`, { method: "DELETE" })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al borrar la entrada")
  }
}

export async function getJournalEntry(id: string): Promise<JournalEntryResponse> {
  const res = await authedFetch(`/api/v1/journal/entries/${id}`)
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Entrada no encontrada")
  }
  return res.json()
}

// Nota: a diferencia de lib/api/events.ts (que devuelve solo `.content`), aquí devolvemos
// el JournalPageResponse completo porque la UI de listado necesita totalPages/totalElements.
export async function getMyJournalEntries(
  filters: JournalEntryFilters = {},
): Promise<JournalPageResponse<JournalEntryResponse>> {
  const qs = new URLSearchParams()
  qs.set("page", String(filters.page ?? 0))
  qs.set("size", String(filters.size ?? 20))
  if (filters.artistId) qs.set("artistId", filters.artistId)
  if (filters.genre) qs.set("genre", filters.genre)
  if (filters.dateFrom) qs.set("dateFrom", filters.dateFrom)
  if (filters.dateTo) qs.set("dateTo", filters.dateTo)

  const res = await authedFetch(`/api/v1/journal/entries/mine?${qs.toString()}`)
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar el diario")
  }
  return res.json()
}

export async function uploadJournalMedia(
  entryId: string,
  mediaType: MediaType,
  file: File,
  durationSeconds?: number,
): Promise<JournalMedia> {
  const formData = new FormData()
  formData.append("mediaType", mediaType)
  formData.append("file", file)
  if (durationSeconds != null) formData.append("durationSeconds", String(durationSeconds))

  const res = await authedFetch(`/api/v1/journal/entries/${entryId}/media?mediaType=${mediaType}`, {
    method: "POST",
    body: formData,
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al subir el adjunto")
  }
  return res.json()
}

export async function deleteJournalMedia(entryId: string, mediaId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/journal/entries/${entryId}/media/${mediaId}`, {
    method: "DELETE",
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al borrar el adjunto")
  }
}

export async function getRatingTemplates(genre?: MusicGenre): Promise<RatingTemplateResponse> {
  const qs = genre ? `?genre=${genre}` : ""
  const res = await authedFetch(`/api/v1/journal/rating-templates${qs}`)
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar las sugerencias")
  }
  return res.json()
}

// ── Social: fotos de la gente que sigues y reportes ──────────────────────────

export interface FollowingJournalEntry {
  entry: JournalEntryResponse
  authorName: string | null
}

export async function getFollowingJournal(): Promise<FollowingJournalEntry[]> {
  const res = await authedFetch("/api/v1/journal/following")
  if (!res.ok) throw new ApiException(res.status, "No se pudieron cargar las fotos de tu gente")
  return res.json()
}

/** Fotos y vídeos de un concierto: los tuyos y los que comparte la gente que sigues. */
export async function getEventJournal(eventId: string): Promise<FollowingJournalEntry[]> {
  const res = await authedFetch(`/api/v1/journal/events/${eventId}`)
  if (!res.ok) throw new ApiException(res.status, "Error al cargar las fotos del concierto")
  return res.json()
}

export async function reportJournalEntry(entryId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/journal/entries/${entryId}/reports`, { method: "POST" })
  if (!res.ok) throw new ApiException(res.status, "No se pudo enviar el reporte")
}

export interface ReportedJournalEntry {
  entry: JournalEntryResponse
  authorName: string | null
  reportCount: number
  firstReportedAt: string
}

export async function getJournalReports(): Promise<ReportedJournalEntry[]> {
  const res = await authedFetch("/api/v1/admin/journal-reports")
  if (!res.ok) throw new ApiException(res.status, "No se pudieron cargar los reportes")
  return res.json()
}

export async function resolveJournalReport(entryId: string, action: "remove" | "dismiss"): Promise<void> {
  const res = await authedFetch(`/api/v1/admin/journal-reports/${entryId}/${action}`, { method: "POST" })
  if (!res.ok) throw new ApiException(res.status, "No se pudo resolver el reporte")
}
