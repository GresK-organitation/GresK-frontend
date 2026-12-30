import { apiError, authedFetch, request } from "./client"
import type { EventQuoteResponse, SupplierSuggestion } from "./types/quotation"

// ── CRUD ──────────────────────────────────────────────────────────────────────

export async function createEventQuote(eventId: string, currency: string): Promise<EventQuoteResponse> {
  const res = await authedFetch(`/api/v1/events/${eventId}/quote`, {
    method: "POST",
    body: JSON.stringify({ currency }),
  })
  if (!res.ok) {
    if (res.status === 409) {
      throw await apiError(res, "Ya existe una cotización para este evento")
    }
    if (res.status === 422) {
      throw await apiError(res, "El evento no tiene artista asignado")
    }
    throw await apiError(res, "Error al generar la cotización")
  }
  return res.json()
}

export async function getEventQuote(eventId: string): Promise<EventQuoteResponse> {
  return request<EventQuoteResponse>(`/api/v1/events/${eventId}/quote`, "Cotización no encontrada")
}

/** Un proveedor sugerido por cada línea que todavía no tiene; vacío si está confirmada. */
export function getSupplierSuggestions(eventId: string): Promise<SupplierSuggestion[]> {
  return request<SupplierSuggestion[]>(`/api/v1/events/${eventId}/quote/suggestions`, "Error al buscar proveedores")
}

export async function assignQuoteLineSupplier(
  eventId: string,
  lineId: string,
  payload: { supplierId: string; catalogItemId: string },
): Promise<EventQuoteResponse> {
  const res = await authedFetch(`/api/v1/events/${eventId}/quote/lines/${lineId}/supplier`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    if (res.status === 409) {
      throw await apiError(res, "La cotización ya está confirmada y no se puede editar")
    }
    throw await apiError(res, "Error al asignar el proveedor")
  }
  return res.json()
}

export async function confirmEventQuote(eventId: string): Promise<EventQuoteResponse> {
  return request<EventQuoteResponse>(`/api/v1/events/${eventId}/quote/confirm`, "Error al confirmar la cotización", "POST")
}
