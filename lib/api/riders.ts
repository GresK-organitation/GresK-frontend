import { authedFetch, ApiException, API_BASE_URL } from "./client"

// ── Shared enums ──────────────────────────────────────────────────────────────

export type RiderItemCategory =
  | "SOUND_PA"
  | "MICROPHONE"
  | "BACKLINE"
  | "LIGHTING"
  | "STAGE"
  | "CATERING"
  | "DRESSING_ROOM"
  | "DIET"
  | "ACCOMMODATION"
  | "TRANSPORT"
  | "OTHER"

export const TECHNICAL_RIDER_CATEGORIES: RiderItemCategory[] = [
  "SOUND_PA", "MICROPHONE", "BACKLINE", "LIGHTING", "STAGE", "OTHER",
]

export const HOSPITALITY_RIDER_CATEGORIES: RiderItemCategory[] = [
  "CATERING", "DRESSING_ROOM", "DIET", "ACCOMMODATION", "TRANSPORT",
]

export const isHospitalityCategory = (c: RiderItemCategory) => HOSPITALITY_RIDER_CATEGORIES.includes(c)

export const RIDER_ITEM_CATEGORY_LABELS: Record<RiderItemCategory, string> = {
  SOUND_PA: "Sonido / PA",
  MICROPHONE: "Micrófonos",
  BACKLINE: "Backline",
  LIGHTING: "Iluminación",
  STAGE: "Escenario",
  CATERING: "Catering",
  DRESSING_ROOM: "Camerino",
  DIET: "Dieta",
  ACCOMMODATION: "Alojamiento",
  TRANSPORT: "Transporte",
  OTHER: "Otros",
}

export type FulfillmentSource = "UNRESOLVED" | "VENUE_STOCK" | "RENTAL_EXTERNAL" | "ARTIST_PROVIDED"

export const FULFILLMENT_SOURCE_LABELS: Record<FulfillmentSource, string> = {
  UNRESOLVED: "Sin resolver",
  VENUE_STOCK: "Stock de la sala",
  RENTAL_EXTERNAL: "Alquiler externo",
  ARTIST_PROVIDED: "Aportado por el artista",
}

export type SubstitutionStatus = "PROPOSED" | "APPROVED" | "REJECTED"
export type ProposedBy = "PROMOTER" | "ARTIST_MANAGEMENT"

// ── Value object types ────────────────────────────────────────────────────────

export interface StageDimensionsData {
  widthMeters: number | null
  depthMeters: number | null
  minHeightMeters: number | null
  powerOutlets: number | null
  hasDrumRiser: boolean
}

export interface StageElementData {
  elementId: string | null
  type: string
  xPercent: number
  yPercent: number
  rotationDegrees: number
  label: string | null
}

export interface StaffMemberData {
  role: string
  name: string
}

export interface RiderLineItemEquivalence {
  proposedAlternative: string
  proposedBy: ProposedBy
  notes: string | null
  status: SubstitutionStatus
}

export interface RiderLineItem {
  id: string
  category: RiderItemCategory
  description: string
  quantity: number
  required: boolean
  attributes: Record<string, string>
  fulfillmentSource: FulfillmentSource
  equivalence: RiderLineItemEquivalence | null
  notes: string | null
}

export interface CreateRiderLineItemPayload {
  category: RiderItemCategory
  description: string
  quantity: number
  required: boolean
  attributes?: Record<string, string>
  notes?: string | null
}

// ── Response types ────────────────────────────────────────────────────────────

export interface RiderResponse {
  id: string
  artistId: string
  promoterId: string
  name: string
  status: "DRAFT" | "PUBLISHED"
  version: number
  shareToken: string | null
  soundCheckDurationMinutes: number | null
  soundCheckNotes: string | null
  stageDimensions: StageDimensionsData | null
  stageElements: StageElementData[]
  staff: StaffMemberData[]
  lineItems: RiderLineItem[]
  additionalNotes: string | null
  hospitalityNotes: string | null
  archived: boolean
  createdAt: string
  updatedAt: string
}

export interface ChecklistEntryResponse {
  entryId: string
  category: RiderItemCategory
  description: string
  quantity: number
  required: boolean
  confirmed: boolean
  confirmedAt: string | null
  confirmedNotes: string | null
}

export interface ChecklistResponse {
  id: string
  eventId: string
  riderId: string
  completionPercent: number
  items: ChecklistEntryResponse[]
  alertSentAt: string | null
  createdAt: string
  updatedAt: string
  /** Qué ha cambiado en el rider desde que se generó o actualizó el checklist. */
  changes?: { added: string[]; changed: string[]; removed: string[] }
}

export interface PendingRiderResponse {
  eventId: string
  eventTitle: string
  eventDate: string
  riderId: string
  riderName: string
  unconfirmedRequiredCount: number
  totalRequiredCount: number
  completionPercent: number
}

export interface RiderAlertResponse {
  id: string
  promoterId: string
  eventId: string
  riderId: string
  message: string
  read: boolean
  createdAt: string
}

export interface UpdateRiderPayload {
  name?: string | null
  soundCheckDurationMinutes?: number | null
  soundCheckNotes?: string | null
  staff?: StaffMemberData[] | null
  stageDimensions?: StageDimensionsData | null
  stageElements?: StageElementData[] | null
  additionalNotes?: string | null
  hospitalityNotes?: string | null
}

// ── Rider CRUD ────────────────────────────────────────────────────────────────

export async function createRider(artistId: string, name: string): Promise<RiderResponse> {
  const res = await authedFetch("/api/v1/riders", {
    method: "POST",
    body: JSON.stringify({ artistId, name }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al crear el rider")
  }
  return res.json()
}

export async function getRider(riderId: string): Promise<RiderResponse> {
  const res = await authedFetch(`/api/v1/riders/${riderId}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Rider no encontrado")
  }
  return res.json()
}

export async function updateRider(riderId: string, payload: UpdateRiderPayload): Promise<RiderResponse> {
  const res = await authedFetch(`/api/v1/riders/${riderId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al actualizar el rider")
  }
  return res.json()
}

export async function publishRider(riderId: string): Promise<RiderResponse> {
  const res = await authedFetch(`/api/v1/riders/${riderId}/publish`, { method: "POST" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al publicar el rider")
  }
  return res.json()
}

export async function cloneRider(riderId: string): Promise<RiderResponse> {
  const res = await authedFetch(`/api/v1/riders/${riderId}/clone`, { method: "POST" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al clonar el rider")
  }
  return res.json()
}

export async function getPublicRider(riderId: string, token: string): Promise<RiderResponse> {
  const res = await fetch(`${API_BASE_URL}/api/v1/riders/${riderId}/public/${token}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Rider no disponible")
  }
  return res.json()
}

/** Todos los riders de la promotora, el último actualizado primero. */
export async function getMyRiders(): Promise<RiderResponse[]> {
  const res = await authedFetch("/api/v1/riders")
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar los riders")
  }
  return res.json()
}

export async function getArtistRiders(artistId: string): Promise<RiderResponse[]> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/riders`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar riders del artista")
  }
  return res.json()
}

export async function downloadRiderPdf(riderId: string): Promise<void> {
  const token = localStorage.getItem("gresk_token")
  const res = await fetch(`${API_BASE_URL}/api/v1/riders/${riderId}/pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) throw new ApiException(res.status, "Error al descargar PDF")
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `rider-${riderId}.pdf`
  a.click()
  URL.revokeObjectURL(url)
}

// ── Line items ────────────────────────────────────────────────────────────────

export async function addRiderLineItem(
  riderId: string,
  payload: CreateRiderLineItemPayload,
): Promise<RiderResponse> {
  const res = await authedFetch(`/api/v1/riders/${riderId}/line-items`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al añadir el ítem")
  }
  // El backend responde solo con el ítem creado: se vuelve a pedir el rider completo.
  return getRider(riderId)
}

export async function removeRiderLineItem(riderId: string, lineItemId: string): Promise<RiderResponse> {
  const res = await authedFetch(`/api/v1/riders/${riderId}/line-items/${lineItemId}`, {
    method: "DELETE",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al quitar el ítem")
  }
  // El backend responde 204, sin cuerpo: se vuelve a pedir el rider completo.
  return getRider(riderId)
}

export async function setLineItemFulfillment(
  riderId: string,
  lineItemId: string,
  source: FulfillmentSource,
): Promise<RiderResponse> {
  const res = await authedFetch(`/api/v1/riders/${riderId}/line-items/${lineItemId}/fulfillment`, {
    method: "POST",
    body: JSON.stringify({ fulfillmentSource: source }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al marcar el fulfillment")
  }
  return res.json()
}

export async function proposeLineItemSubstitution(
  riderId: string,
  lineItemId: string,
  payload: { proposedAlternative: string; proposedBy: ProposedBy; notes?: string | null },
): Promise<RiderResponse> {
  const res = await authedFetch(`/api/v1/riders/${riderId}/line-items/${lineItemId}/substitution`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al proponer la sustitución")
  }
  return res.json()
}

export async function decideLineItemSubstitution(
  riderId: string,
  lineItemId: string,
  approve: boolean,
): Promise<RiderResponse> {
  const res = await authedFetch(`/api/v1/riders/${riderId}/line-items/${lineItemId}/substitution/decision`, {
    method: "POST",
    body: JSON.stringify({ approve }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al decidir la sustitución")
  }
  return res.json()
}

// ── Checklist ─────────────────────────────────────────────────────────────────

export async function linkRiderToEvent(eventId: string, riderId: string): Promise<ChecklistResponse> {
  const res = await authedFetch(`/api/v1/events/${eventId}/rider`, {
    method: "POST",
    body: JSON.stringify({ riderId }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al vincular rider al evento")
  }
  return res.json()
}

export async function getEventChecklist(eventId: string): Promise<ChecklistResponse> {
  const res = await authedFetch(`/api/v1/events/${eventId}/checklist`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar el checklist")
  }
  return res.json()
}

export async function confirmChecklistItem(
  eventId: string,
  entryId: string,
  confirmedNotes?: string,
): Promise<ChecklistResponse> {
  const res = await authedFetch(`/api/v1/events/${eventId}/checklist/${entryId}/confirm`, {
    method: "PATCH",
    body: JSON.stringify({ confirmedNotes: confirmedNotes ?? null }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al confirmar item")
  }
  return res.json()
}

// ── Alerts ────────────────────────────────────────────────────────────────────

export async function getRiderAlerts(): Promise<RiderAlertResponse[]> {
  const res = await authedFetch("/api/v1/promoter/rider-alerts")
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar alertas de rider")
  }
  return res.json()
}

export async function markAlertRead(alertId: string): Promise<RiderAlertResponse> {
  const res = await authedFetch(`/api/v1/promoter/rider-alerts/${alertId}/read`, { method: "PATCH" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al marcar alerta como leída")
  }
  return res.json()
}

export async function getPendingRiders(): Promise<PendingRiderResponse[]> {
  const res = await authedFetch("/api/v1/promoter/pending-riders")
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar riders pendientes")
  }
  return res.json()
}

// ── Plantillas, archivo, edición de ítems y checklist ─────────────────────────

export type RiderTemplate = "rock-band" | "dj-set" | "acoustic-duo"

async function send<T>(path: string, method: string, failure: string, body?: unknown): Promise<T> {
  const res = await authedFetch(path, { method, ...(body !== undefined && { body: JSON.stringify(body) }) })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? failure)
  }
  return res.json()
}

export const createRiderFromTemplate = (template: RiderTemplate, artistId: string, name: string) =>
  send<RiderResponse>("/api/v1/riders/from-template", "POST", "Error al crear el rider", { template, artistId, name })

export const setRiderArchived = (riderId: string, archived: boolean) =>
  send<RiderResponse>(`/api/v1/riders/${riderId}/${archived ? "archive" : "restore"}`, "POST", "No se pudo archivar el rider")

export const updateRiderLineItem = (riderId: string, lineItemId: string, payload: CreateRiderLineItemPayload) =>
  send<RiderResponse>(`/api/v1/riders/${riderId}/line-items/${lineItemId}`, "PUT", "Error al guardar el ítem", payload)

/** Pone el checklist al día con su rider o, con riderId, lo cambia por otro. Conserva lo confirmado sin cambios. */
export const updateEventChecklist = (eventId: string, riderId?: string) =>
  send<ChecklistResponse>(`/api/v1/events/${eventId}/checklist`, "PUT", "No se pudo actualizar el checklist",
    riderId ? { riderId } : {})
