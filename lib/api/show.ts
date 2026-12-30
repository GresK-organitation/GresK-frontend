import { apiError, authedFetch, request } from "./client"
import { allPages } from "./page"
import type { PageResponse } from "./types/page"
import type {
  AddLogEntryPayload,
  CancelShowPayload,
  CreateShowPayload,
  DuplicateShowPayload,
  FinancialViabilityReport,
  ListingDraftPayload,
  PlaceHoldPayload,
  SettleShowPayload,
  ShowLogEntryResponse,
  ShowResponse,
  ShowStatus,
  SimulateShowPayload,
  UpdateShowPayload,
  UpdateShowVenuePayload,
} from "./types/show"

/** Clave localStorage del borrador de show en curso — compartida por new-event, el
 *  botón "nueva producción" (para limpiarla antes de navegar) y productions/page.tsx. */
export const SHOW_DRAFT_STORAGE_KEY = "gresk_draft_show_id"

const DEFAULT_HOLD: PlaceHoldPayload = { holdDurationHours: 72 }

// ── Helper de error ──────────────────────────────────────────────────────────
// ── Ficha y edición ──────────────────────────────────────────────────────────

export async function createShow(payload: CreateShowPayload): Promise<ShowResponse> {
  return request<ShowResponse>("/api/v1/shows", "Error al crear el show", "POST", payload)
}

export async function getShows(params?: { status?: ShowStatus }): Promise<ShowResponse[]> {
  const status = params?.status ? `&status=${params.status}` : ""
  return allPages<ShowResponse>(async (page, size) => {
    return request<PageResponse<ShowResponse>>(`/api/v1/shows?page=${page}&size=${size}${status}`, "Error al cargar los shows")
  })
}

export async function getShow(id: string): Promise<ShowResponse> {
  return request<ShowResponse>(`/api/v1/shows/${id}`, "Show no encontrado")
}

export async function updateShow(id: string, payload: UpdateShowPayload): Promise<ShowResponse> {
  return request<ShowResponse>(`/api/v1/shows/${id}`, "Error al editar el show", "PUT", payload)
}

export async function updateShowVenue(id: string, payload: UpdateShowVenuePayload): Promise<ShowResponse> {
  return request<ShowResponse>(`/api/v1/shows/${id}/venue`, "Error al asignar el recinto", "PUT", payload)
}

export async function simulateShow(
  id: string,
  payload: SimulateShowPayload,
): Promise<FinancialViabilityReport> {
  return request<FinancialViabilityReport>(`/api/v1/shows/${id}/simulate`, "Error al calcular la simulación", "POST", payload)
}

// ── Ficha de venta pública ───────────────────────────────────────────────────
// Crea o actualiza el Event vinculado en DRAFT — se puede llamar en cualquier
// momento antes de EN_VENTA, no solo tras confirmar. open-sales luego solo publica.

export async function setShowListingDraft(
  id: string,
  payload: ListingDraftPayload,
  coverImage?: File,
): Promise<ShowResponse> {
  const formData = new FormData()
  formData.append("data", new Blob([JSON.stringify(payload)], { type: "application/json" }))
  if (coverImage) {
    formData.append("coverImage", coverImage)
  }
  const res = await authedFetch(`/api/v1/shows/${id}/listing`, {
    method: "PUT",
    body: formData,
  })
  if (!res.ok) throw await apiError(res, "Error al guardar la ficha de venta")
  return res.json()
}

// ── Máquina de estados ───────────────────────────────────────────────────────

export async function holdShow(id: string, payload: PlaceHoldPayload = DEFAULT_HOLD): Promise<ShowResponse> {
  return request<ShowResponse>(`/api/v1/shows/${id}/hold`, "Error al poner el show en opción", "POST", payload)
}

export async function confirmShow(id: string): Promise<ShowResponse> {
  return request<ShowResponse>(`/api/v1/shows/${id}/confirm`, "Error al confirmar el show", "POST")
}

export async function openSales(id: string): Promise<ShowResponse> {
  return request<ShowResponse>(`/api/v1/shows/${id}/open-sales`, "Error al abrir la venta", "POST")
}

export async function startExecution(id: string): Promise<ShowResponse> {
  return request<ShowResponse>(`/api/v1/shows/${id}/start-execution`, "Error al iniciar la ejecución", "POST")
}

export async function finishShow(id: string): Promise<ShowResponse> {
  return request<ShowResponse>(`/api/v1/shows/${id}/finish`, "Error al finalizar el show", "POST")
}

export async function settleShow(id: string, payload: SettleShowPayload): Promise<ShowResponse> {
  return request<ShowResponse>(`/api/v1/shows/${id}/settle`, "Error al liquidar el show", "POST", payload)
}

export async function cancelShow(id: string, payload: CancelShowPayload = {}): Promise<ShowResponse> {
  return request<ShowResponse>(`/api/v1/shows/${id}/cancel`, "Error al cancelar el show", "POST", payload)
}

export async function duplicateShow(id: string, payload: DuplicateShowPayload): Promise<ShowResponse> {
  return request<ShowResponse>(`/api/v1/shows/${id}/duplicate`, "Error al duplicar el show", "POST", payload)
}

// ── Bitácora ─────────────────────────────────────────────────────────────────

export async function getShowTimeline(id: string): Promise<ShowLogEntryResponse[]> {
  return allPages<ShowLogEntryResponse>(async (page, size) => {
    return request<PageResponse<ShowLogEntryResponse>>(`/api/v1/shows/${id}/timeline?page=${page}&size=${size}`, "Error al cargar la bitácora")
  })
}

export async function addTimelineEntry(id: string, payload: AddLogEntryPayload): Promise<ShowLogEntryResponse> {
  return request<ShowLogEntryResponse>(`/api/v1/shows/${id}/timeline`, "Error al añadir la entrada", "POST", payload)
}
