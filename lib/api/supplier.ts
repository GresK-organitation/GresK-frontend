import { authedFetch, apiError } from "./client"
import { allPages, type PageResponse } from "./page"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type SupplierCategory =
  | "SOUND"
  | "LIGHTING"
  | "BACKLINE_RENTAL"
  | "STAGING"
  | "CATERING"
  | "ACCOMMODATION"
  | "TRANSPORT"
  | "SECURITY"
  | "OTHER"

export const SUPPLIER_CATEGORY_LABELS: Record<SupplierCategory, string> = {
  SOUND: "Sonido",
  LIGHTING: "Iluminación",
  BACKLINE_RENTAL: "Alquiler de backline",
  STAGING: "Escenario",
  CATERING: "Catering",
  ACCOMMODATION: "Alojamiento",
  TRANSPORT: "Transporte",
  SECURITY: "Seguridad",
  OTHER: "Otros",
}

export type PricingUnit = "FLAT" | "PER_DAY" | "PER_UNIT" | "PER_PERSON"

export const PRICING_UNIT_LABELS: Record<PricingUnit, string> = {
  FLAT: "Tarifa plana",
  PER_DAY: "Por día",
  PER_UNIT: "Por unidad",
  PER_PERSON: "Por persona",
}

// ── Response types ────────────────────────────────────────────────────────────

export interface SupplierCatalogItem {
  id: string
  category: SupplierCategory
  itemName: string
  unitPriceAmount: number
  unitPriceCurrency: string
  pricingUnit: PricingUnit
  leadTimeDays: number | null
  active: boolean
  notes: string | null
}

export interface SupplierResponse {
  id: string
  promoterId: string
  name: string
  specialties: SupplierCategory[]
  contactName: string | null
  contactEmail: string | null
  contactPhone: string | null
  serviceCity: string | null
  active: boolean
  catalog: SupplierCatalogItem[]
  createdAt: string
}

export interface CreateSupplierPayload {
  name: string
  specialties: SupplierCategory[]
  contactName?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
  serviceCity?: string | null
}

export interface CreateCatalogItemPayload {
  category: SupplierCategory
  itemName: string
  unitPriceAmount: number
  unitPriceCurrency: string
  pricingUnit: PricingUnit
  leadTimeDays?: number | null
  notes?: string | null
}

/** Resumen de uso de un proveedor en las cotizaciones de la promotora. */
export interface SupplierUsageSummary {
  supplierId: string
  eventsCount: number
  /** Un importe por moneda. */
  totals: { amount: number; currency: string }[]
  lastUsedAt: string | null
  lastEventTitle: string | null
}

export interface SupplierUsageLine {
  eventId: string
  eventTitle: string
  eventDate: string | null
  description: string
  quantity: number
  unitCost: number | null
  currency: string | null
  subtotal: number | null
}

// ── CRUD ──────────────────────────────────────────────────────────────────────

export async function createSupplier(payload: CreateSupplierPayload): Promise<SupplierResponse> {
  const res = await authedFetch("/api/v1/suppliers", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al crear el proveedor")
  }
  return res.json()
}

export async function getSupplier(supplierId: string): Promise<SupplierResponse> {
  const res = await authedFetch(`/api/v1/suppliers/${supplierId}`)
  if (!res.ok) {
    throw await apiError(res, "Proveedor no encontrado")
  }
  return res.json()
}

/** Los proveedores de la promotora. Sin `activeOnly` también salen los que están de baja. */
export function searchSuppliers(filters: {
  category?: SupplierCategory
  city?: string
  activeOnly?: boolean
} = {}): Promise<SupplierResponse[]> {
  const params = new URLSearchParams()
  if (filters.category) params.set("category", filters.category)
  if (filters.city) params.set("city", filters.city)
  if (filters.activeOnly) params.set("activeOnly", "true")
  return listAll("/api/v1/suppliers", "Error al buscar proveedores", params)
}

export async function addCatalogItem(
  supplierId: string,
  payload: CreateCatalogItemPayload,
): Promise<SupplierCatalogItem> {
  const res = await authedFetch(`/api/v1/suppliers/${supplierId}/catalog-items`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al añadir el ítem de catálogo")
  }
  return res.json()
}

export async function deactivateSupplier(supplierId: string): Promise<SupplierResponse> {
  const res = await authedFetch(`/api/v1/suppliers/${supplierId}/deactivate`, { method: "PATCH" })
  if (!res.ok) {
    throw await apiError(res, "Error al desactivar el proveedor")
  }
  return res.json()
}

/** Dónde se ha usado cada proveedor (ausentes = nunca usado). */
export function getSupplierUsageSummary(): Promise<SupplierUsageSummary[]> {
  return listAll("/api/v1/suppliers/usage-summary", "Error al cargar el historial de proveedores")
}

export function getSupplierUsage(supplierId: string): Promise<SupplierUsageLine[]> {
  return listAll(`/api/v1/suppliers/${supplierId}/usage`, "Error al cargar el historial del proveedor")
}

/** Todas las páginas de un listado. */
function listAll<T>(path: string, errorText: string, filters = new URLSearchParams()): Promise<T[]> {
  return allPages(async (page, size): Promise<PageResponse<T>> => {
    const params = new URLSearchParams(filters)
    params.set("page", String(page))
    params.set("size", String(size))
    const res = await authedFetch(`${path}?${params}`)
    if (!res.ok) throw await apiError(res, errorText)
    return res.json()
  })
}
