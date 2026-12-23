import { authedFetch, apiError } from "./client"
import { allPages, type PageResponse } from "./page"

// ── Tipos ────────────────────────────────────────────────────────────────────
// Contrato verificado contra el OpenAPI real del backend (GET /v3/api-docs).

export type ShowStatus =
  | "BORRADOR"
  | "OPCION_HOLD"
  | "CONFIRMADO"
  | "EN_VENTA"
  | "EN_EJECUCION"
  | "FINALIZADO"
  | "LIQUIDADO"
  | "CANCELADO"

export interface VenueBooking {
  venueId: string
  venueName: string
  capacityConfigCode: string
  capacityConfigLabel: string
  confirmedCapacity: number
  street?: string
  city?: string
  country?: string
  latitude?: number
  longitude?: number
}

/** Clave localStorage del borrador de show en curso — compartida por new-event, el
 *  botón "nueva producción" (para limpiarla antes de navegar) y productions/page.tsx. */
export const SHOW_DRAFT_STORAGE_KEY = "gresk_draft_show_id"

export interface HoldWindow {
  placedAt: string
  expiresAt: string   // ISO-8601
  expired: boolean
}

export interface CostLineItem {
  category:
    | "VENUE_RENTAL" | "ARTIST_FEES" | "PRODUCTION_TECHNICAL" | "MARKETING"
    | "SECURITY" | "INSURANCE" | "STAFF" | "TICKETING_FEES" | "OTHER"
  label: string
  amount: number
  nature: "FIXED" | "VARIABLE_PER_ATTENDEE"
}

export interface FinancialSimulation {
  costLineItems: CostLineItem[]
  avgTicketPrice: number
  expectedSelloutPercent: number
  currency: string
}

export interface Settlement {
  actualAttendance: number | null
  actualRevenue: number
  actualCosts: number
  netResult: number
  settledAt: string
}

export interface ShowResponse {
  id: string
  promoterId: string
  name: string
  scheduledDate: string | null   // ISO-8601
  status: ShowStatus
  venueBooking: VenueBooking | null
  holdWindow: HoldWindow | null
  financialSimulation: FinancialSimulation | null
  settlement: Settlement | null
  linkedMarketplaceEventId: string | null
  cancellationReason: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateShowPayload {
  name: string
  tentativeDate?: string
}

export interface UpdateShowPayload {
  name: string
  scheduledDate?: string
}

export interface UpdateShowVenuePayload {
  venueId: string
  capacityConfigCode: string
}

export interface SimulateShowPayload {
  costLineItems: CostLineItem[]
  avgTicketPrice: number
  expectedSelloutPercent?: number
  currency: string
}

export interface FinancialViabilityReport {
  totalFixedCosts: number
  variableCostPerAttendee: number
  contributionMarginPerTicket: number
  breakEvenAttendees: number
  breakEvenPercentOfCapacity: number
  projectedAttendance: number
  projectedRevenue: number
  projectedProfit: number
  marginOfSafetyPercent: number
  viable: boolean
}

export type ShowGenre =
  | "ROCK" | "POP" | "TECHNO" | "REGGAETON" | "HIP_HOP" | "HOUSE" | "INDIE"
  | "METAL" | "TRAP" | "JAZZ" | "CLASSICAL" | "FLAMENCO" | "R_AND_B" | "PUNK"
  | "LATIN_JAZZ" | "ELECTRONIC" | "SURPRISE"

// La dirección del listado ya no se puede sobreescribir aquí — se hereda
// siempre del venue que el show tiene seleccionado (PUT /shows/{id}/venue).
export interface ListingDraftPayload {
  genres: ShowGenre[]
  ticketPrice: number
  currency: string
  totalCapacity: number
  description?: string
  artistIds?: string[]
}

export interface DuplicateShowPayload {
  name: string
}

export interface PlaceHoldPayload {
  holdDurationHours: number
}

const DEFAULT_HOLD: PlaceHoldPayload = { holdDurationHours: 72 }

export interface SettleShowPayload {
  actualAttendance?: number
  actualRevenue: number
  actualCosts: number
}

export interface CancelShowPayload {
  reason?: string
}

export type LogEntryType = "COMMUNICATION" | "DECISION" | "AGREEMENT" | "INCIDENT" | "STATUS_CHANGE" | "NOTE"

export interface ShowLogEntryResponse {
  id: string
  showId: string
  type: LogEntryType
  actor: string
  occurredAt: string
  description: string
  relatedParty: string | null
  attachments: string[]
}

export interface AddLogEntryPayload {
  type: LogEntryType
  actor: string
  description: string
  relatedParty?: string
  attachmentAssetIds?: string[]
}

// ── Helper de error ──────────────────────────────────────────────────────────

async function throwApiError(res: Response, fallback: string): Promise<never> {
  throw await apiError(res, fallback)
}

// ── Ficha y edición ──────────────────────────────────────────────────────────

export async function createShow(payload: CreateShowPayload): Promise<ShowResponse> {
  const res = await authedFetch("/api/v1/shows", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al crear el show")
  return res.json()
}

export async function getShows(params?: { status?: ShowStatus }): Promise<ShowResponse[]> {
  const status = params?.status ? `&status=${params.status}` : ""
  return allPages<ShowResponse>(async (page, size) => {
    const res = await authedFetch(`/api/v1/shows?page=${page}&size=${size}${status}`)
    if (!res.ok) await throwApiError(res, "Error al cargar los shows")
    return res.json() as Promise<PageResponse<ShowResponse>>
  })
}

export async function getShow(id: string): Promise<ShowResponse> {
  const res = await authedFetch(`/api/v1/shows/${id}`)
  if (!res.ok) await throwApiError(res, "Show no encontrado")
  return res.json()
}

export async function updateShow(id: string, payload: UpdateShowPayload): Promise<ShowResponse> {
  const res = await authedFetch(`/api/v1/shows/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al editar el show")
  return res.json()
}

export async function updateShowVenue(id: string, payload: UpdateShowVenuePayload): Promise<ShowResponse> {
  const res = await authedFetch(`/api/v1/shows/${id}/venue`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al asignar el recinto")
  return res.json()
}

export async function simulateShow(
  id: string,
  payload: SimulateShowPayload,
): Promise<FinancialViabilityReport> {
  const res = await authedFetch(`/api/v1/shows/${id}/simulate`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al calcular la simulación")
  return res.json()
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
  if (!res.ok) await throwApiError(res, "Error al guardar la ficha de venta")
  return res.json()
}

// ── Máquina de estados ───────────────────────────────────────────────────────

export async function holdShow(id: string, payload: PlaceHoldPayload = DEFAULT_HOLD): Promise<ShowResponse> {
  const res = await authedFetch(`/api/v1/shows/${id}/hold`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al poner el show en opción")
  return res.json()
}

export async function confirmShow(id: string): Promise<ShowResponse> {
  const res = await authedFetch(`/api/v1/shows/${id}/confirm`, { method: "POST" })
  if (!res.ok) await throwApiError(res, "Error al confirmar el show")
  return res.json()
}

export async function openSales(id: string): Promise<ShowResponse> {
  const res = await authedFetch(`/api/v1/shows/${id}/open-sales`, { method: "POST" })
  if (!res.ok) await throwApiError(res, "Error al abrir la venta")
  return res.json()
}

export async function startExecution(id: string): Promise<ShowResponse> {
  const res = await authedFetch(`/api/v1/shows/${id}/start-execution`, { method: "POST" })
  if (!res.ok) await throwApiError(res, "Error al iniciar la ejecución")
  return res.json()
}

export async function finishShow(id: string): Promise<ShowResponse> {
  const res = await authedFetch(`/api/v1/shows/${id}/finish`, { method: "POST" })
  if (!res.ok) await throwApiError(res, "Error al finalizar el show")
  return res.json()
}

export async function settleShow(id: string, payload: SettleShowPayload): Promise<ShowResponse> {
  const res = await authedFetch(`/api/v1/shows/${id}/settle`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al liquidar el show")
  return res.json()
}

export async function cancelShow(id: string, payload: CancelShowPayload = {}): Promise<ShowResponse> {
  const res = await authedFetch(`/api/v1/shows/${id}/cancel`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al cancelar el show")
  return res.json()
}

export async function duplicateShow(id: string, payload: DuplicateShowPayload): Promise<ShowResponse> {
  const res = await authedFetch(`/api/v1/shows/${id}/duplicate`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al duplicar el show")
  return res.json()
}

// ── Bitácora ─────────────────────────────────────────────────────────────────

export async function getShowTimeline(id: string): Promise<ShowLogEntryResponse[]> {
  return allPages<ShowLogEntryResponse>(async (page, size) => {
    const res = await authedFetch(`/api/v1/shows/${id}/timeline?page=${page}&size=${size}`)
    if (!res.ok) await throwApiError(res, "Error al cargar la bitácora")
    return res.json() as Promise<PageResponse<ShowLogEntryResponse>>
  })
}

export async function addTimelineEntry(id: string, payload: AddLogEntryPayload): Promise<ShowLogEntryResponse> {
  const res = await authedFetch(`/api/v1/shows/${id}/timeline`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al añadir la entrada")
  return res.json()
}
