import { apiError, publicFetch, authedFetch, request } from "./client"
import { allPages } from "./page"
import type { PageResponse } from "./types/page"
import type {
  ChecklistResponse,
  CreateRiderLineItemPayload,
  FulfillmentSource,
  PendingRiderResponse,
  ProposedBy,
  PublicRiderResponse,
  RiderAlertResponse,
  RiderItemCategory,
  RiderResponse,
  RiderTemplate,
  UpdateRiderPayload,
} from "./types/rider"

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

export const FULFILLMENT_SOURCE_LABELS: Record<FulfillmentSource, string> = {
  UNRESOLVED: "Sin resolver",
  VENUE_STOCK: "Stock de la sala",
  RENTAL_EXTERNAL: "Alquiler externo",
  ARTIST_PROVIDED: "Aportado por el artista",
}

// ── Rider CRUD ────────────────────────────────────────────────────────────────

export async function createRider(artistId: string, name: string): Promise<RiderResponse> {
  return request<RiderResponse>("/api/v1/riders", "Error al crear el rider", "POST", { artistId, name })
}

export async function getRider(riderId: string): Promise<RiderResponse> {
  return request<RiderResponse>(`/api/v1/riders/${riderId}`, "Rider no encontrado")
}

export async function updateRider(riderId: string, payload: UpdateRiderPayload): Promise<RiderResponse> {
  return request<RiderResponse>(`/api/v1/riders/${riderId}`, "Error al actualizar el rider", "PUT", payload)
}

export async function publishRider(riderId: string): Promise<RiderResponse> {
  return request<RiderResponse>(`/api/v1/riders/${riderId}/publish`, "Error al publicar el rider", "POST")
}

export async function cloneRider(riderId: string): Promise<RiderResponse> {
  return request<RiderResponse>(`/api/v1/riders/${riderId}/clone`, "Error al clonar el rider", "POST")
}

export async function getPublicRider(riderId: string, token: string): Promise<PublicRiderResponse> {
  const res = await publicFetch(`/api/v1/riders/${riderId}/public/${token}`)
  if (!res.ok) {
    throw await apiError(res, "Rider no disponible")
  }
  return res.json()
}

/** Todos los riders de la promotora, el último actualizado primero. */
export async function getMyRiders(): Promise<RiderResponse[]> {
  return allPages<RiderResponse>(async (page, size) => {
    return request<PageResponse<RiderResponse>>(`/api/v1/riders?page=${page}&size=${size}`, "Error al cargar los riders")
  })
}

export async function getArtistRiders(artistId: string): Promise<RiderResponse[]> {
  return allPages<RiderResponse>(async (page, size) => {
    return request<PageResponse<RiderResponse>>(`/api/v1/artists/${artistId}/riders?page=${page}&size=${size}`, "Error al cargar riders del artista")
  })
}

export async function downloadRiderPdf(riderId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/riders/${riderId}/pdf`)
  if (!res.ok) throw await apiError(res, "Error al descargar PDF")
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
    throw await apiError(res, "Error al añadir el ítem")
  }
  // El backend responde solo con el ítem creado: se vuelve a pedir el rider completo.
  return getRider(riderId)
}

export async function removeRiderLineItem(riderId: string, lineItemId: string): Promise<RiderResponse> {
  const res = await authedFetch(`/api/v1/riders/${riderId}/line-items/${lineItemId}`, {
    method: "DELETE",
  })
  if (!res.ok) {
    throw await apiError(res, "Error al quitar el ítem")
  }
  // El backend responde 204, sin cuerpo: se vuelve a pedir el rider completo.
  return getRider(riderId)
}

export async function setLineItemFulfillment(
  riderId: string,
  lineItemId: string,
  source: FulfillmentSource,
): Promise<RiderResponse> {
  return request<RiderResponse>(`/api/v1/riders/${riderId}/line-items/${lineItemId}/fulfillment`, "Error al marcar el fulfillment", "POST", { fulfillmentSource: source })
}

export async function proposeLineItemSubstitution(
  riderId: string,
  lineItemId: string,
  payload: { proposedAlternative: string; proposedBy: ProposedBy; notes?: string | null },
): Promise<RiderResponse> {
  return request<RiderResponse>(`/api/v1/riders/${riderId}/line-items/${lineItemId}/substitution`, "Error al proponer la sustitución", "POST", payload)
}

export async function decideLineItemSubstitution(
  riderId: string,
  lineItemId: string,
  approve: boolean,
): Promise<RiderResponse> {
  return request<RiderResponse>(`/api/v1/riders/${riderId}/line-items/${lineItemId}/substitution/decision`, "Error al decidir la sustitución", "POST", { approve })
}

// ── Checklist ─────────────────────────────────────────────────────────────────

export async function linkRiderToEvent(eventId: string, riderId: string): Promise<ChecklistResponse> {
  return request<ChecklistResponse>(`/api/v1/events/${eventId}/rider`, "Error al vincular rider al evento", "POST", { riderId })
}

export async function getEventChecklist(eventId: string): Promise<ChecklistResponse> {
  return request<ChecklistResponse>(`/api/v1/events/${eventId}/checklist`, "Error al cargar el checklist")
}

export async function confirmChecklistItem(
  eventId: string,
  entryId: string,
  confirmedNotes?: string,
): Promise<ChecklistResponse> {
  return request<ChecklistResponse>(`/api/v1/events/${eventId}/checklist/${entryId}/confirm`, "Error al confirmar item", "PATCH", { confirmedNotes: confirmedNotes ?? null })
}

// ── Alerts ────────────────────────────────────────────────────────────────────

export async function getRiderAlerts(): Promise<RiderAlertResponse[]> {
  return allPages<RiderAlertResponse>(async (page, size) => {
    return request<PageResponse<RiderAlertResponse>>(`/api/v1/promoter/rider-alerts?page=${page}&size=${size}`, "Error al cargar alertas de rider")
  })
}

export async function markAlertRead(alertId: string): Promise<RiderAlertResponse> {
  return request<RiderAlertResponse>(`/api/v1/promoter/rider-alerts/${alertId}/read`, "Error al marcar alerta como leída", "PATCH")
}

export async function getPendingRiders(): Promise<PendingRiderResponse[]> {
  return request<PendingRiderResponse[]>("/api/v1/promoter/pending-riders", "Error al cargar riders pendientes")
}

export const createRiderFromTemplate = (template: RiderTemplate, artistId: string, name: string) =>
  request<RiderResponse>("/api/v1/riders/from-template", "Error al crear el rider", "POST", { template, artistId, name })

export const setRiderArchived = (riderId: string, archived: boolean) =>
  request<RiderResponse>(`/api/v1/riders/${riderId}/${archived ? "archive" : "restore"}`, "No se pudo archivar el rider", "POST")

export const updateRiderLineItem = (riderId: string, lineItemId: string, payload: CreateRiderLineItemPayload) =>
  request<RiderResponse>(`/api/v1/riders/${riderId}/line-items/${lineItemId}`, "Error al guardar el ítem", "PUT", payload)

/** Pone el checklist al día con su rider o, con riderId, lo cambia por otro. Conserva lo confirmado sin cambios. */
export const updateEventChecklist = (eventId: string, riderId?: string) =>
  request<ChecklistResponse>(`/api/v1/events/${eventId}/checklist`, "No se pudo actualizar el checklist", "PUT", riderId ? { riderId } : {})
