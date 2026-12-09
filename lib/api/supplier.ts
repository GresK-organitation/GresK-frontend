import { authedFetch, ApiException } from "./client"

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
  totalSpent: number
  currency: string | null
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
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al crear el proveedor")
  }
  return res.json()
}

export async function getSupplier(supplierId: string): Promise<SupplierResponse> {
  const res = await authedFetch(`/api/v1/suppliers/${supplierId}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Proveedor no encontrado")
  }
  return res.json()
}

export async function searchSuppliers(filters: {
  category?: SupplierCategory
  city?: string
} = {}): Promise<SupplierResponse[]> {
  const params = new URLSearchParams()
  if (filters.category) params.set("category", filters.category)
  if (filters.city) params.set("city", filters.city)
  const query = params.toString()
  const res = await authedFetch(`/api/v1/suppliers${query ? `?${query}` : ""}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al buscar proveedores")
  }
  return res.json()
}

export async function addCatalogItem(
  supplierId: string,
  payload: CreateCatalogItemPayload,
): Promise<SupplierResponse> {
  const res = await authedFetch(`/api/v1/suppliers/${supplierId}/catalog-items`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al añadir el ítem de catálogo")
  }
  return res.json()
}

export async function deactivateSupplier(supplierId: string): Promise<SupplierResponse> {
  const res = await authedFetch(`/api/v1/suppliers/${supplierId}/deactivate`, { method: "PATCH" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al desactivar el proveedor")
  }
  return res.json()
}

/** Una sola llamada para el directorio: dónde se ha usado cada proveedor (ausentes = nunca usado). */
export async function getSupplierUsageSummary(): Promise<SupplierUsageSummary[]> {
  const res = await authedFetch("/api/v1/suppliers/usage-summary")
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar el historial de proveedores")
  }
  return res.json()
}

export async function getSupplierUsage(supplierId: string): Promise<SupplierUsageLine[]> {
  const res = await authedFetch(`/api/v1/suppliers/${supplierId}/usage`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar el historial del proveedor")
  }
  return res.json()
}
