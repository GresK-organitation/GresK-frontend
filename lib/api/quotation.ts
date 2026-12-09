import { authedFetch, ApiException } from "./client"
import type { RiderItemCategory, FulfillmentSource } from "./riders"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type QuoteStatus = "DRAFT" | "CONFIRMED"

// ── Response types ────────────────────────────────────────────────────────────

export interface EventQuoteLine {
  id: string
  riderType: "TECHNICAL" | "HOSPITALITY"
  riderId: string
  lineItemId: string
  category: RiderItemCategory
  description: string
  quantity: number
  fulfillmentSource: FulfillmentSource
  supplierId: string | null
  catalogItemId: string | null
  unitCostAmount: number | null
  unitCostCurrency: string | null
  subtotal: number
}

export interface EventQuoteResponse {
  id: string
  eventId: string
  promoterId: string
  currency: string
  status: QuoteStatus
  lines: EventQuoteLine[]
  totalEstimatedCost: number
  createdAt: string
  updatedAt: string
}

// ── CRUD ──────────────────────────────────────────────────────────────────────

export async function createEventQuote(eventId: string, currency: string): Promise<EventQuoteResponse> {
  const res = await authedFetch(`/api/v1/events/${eventId}/quote`, {
    method: "POST",
    body: JSON.stringify({ currency }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    if (res.status === 409) {
      throw new ApiException(res.status, err.error ?? "Ya existe una cotización para este evento")
    }
    if (res.status === 422) {
      throw new ApiException(res.status, err.error ?? "El evento no tiene artista asignado")
    }
    throw new ApiException(res.status, err.error ?? "Error al generar la cotización")
  }
  return res.json()
}

export async function getEventQuote(eventId: string): Promise<EventQuoteResponse> {
  const res = await authedFetch(`/api/v1/events/${eventId}/quote`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Cotización no encontrada")
  }
  return res.json()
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
    const err = await res.json().catch(() => ({})) as { error?: string }
    if (res.status === 409) {
      throw new ApiException(res.status, err.error ?? "La cotización ya está confirmada y no se puede editar")
    }
    throw new ApiException(res.status, err.error ?? "Error al asignar el proveedor")
  }
  return res.json()
}

export async function confirmEventQuote(eventId: string): Promise<EventQuoteResponse> {
  const res = await authedFetch(`/api/v1/events/${eventId}/quote/confirm`, { method: "POST" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al confirmar la cotización")
  }
  return res.json()
}
