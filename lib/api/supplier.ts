import { request } from "./client"
import { allPages } from "./page"
import type { PageResponse } from "./types/page"
import type {
  CreateCatalogItemPayload,
  CreateSupplierPayload,
  PricingUnit,
  SupplierCatalogItem,
  SupplierCategory,
  SupplierResponse,
  SupplierUsageLine,
  SupplierUsageSummary,
} from "./types/supplier"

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

export const PRICING_UNIT_LABELS: Record<PricingUnit, string> = {
  FLAT: "Tarifa plana",
  PER_DAY: "Por día",
  PER_UNIT: "Por unidad",
  PER_PERSON: "Por persona",
}

// ── CRUD ──────────────────────────────────────────────────────────────────────

export async function createSupplier(payload: CreateSupplierPayload): Promise<SupplierResponse> {
  return request<SupplierResponse>("/api/v1/suppliers", "Error al crear el proveedor", "POST", payload)
}

export async function getSupplier(supplierId: string): Promise<SupplierResponse> {
  return request<SupplierResponse>(`/api/v1/suppliers/${supplierId}`, "Proveedor no encontrado")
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
  return request<SupplierCatalogItem>(`/api/v1/suppliers/${supplierId}/catalog-items`, "Error al añadir el ítem de catálogo", "POST", payload)
}

export async function deactivateSupplier(supplierId: string): Promise<SupplierResponse> {
  return request<SupplierResponse>(`/api/v1/suppliers/${supplierId}/deactivate`, "Error al desactivar el proveedor", "PATCH")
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
    return request<PageResponse<T>>(`${path}?${params}`, errorText)
  })
}
