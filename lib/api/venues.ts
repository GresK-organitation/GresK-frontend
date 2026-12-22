import { authedFetch, apiError } from "./client"
import { allPages, type PageResponse } from "./page"

// ── Tipos ────────────────────────────────────────────────────────────────────
// Contrato verificado contra el OpenAPI real del backend (GET /v3/api-docs).

export interface VenuePayload {
  name: string
  street: string
  city: string
  country: string
  latitude: number
  longitude: number
  externalPlaceId?: string   // id de Google Places — evita duplicados en el catálogo compartido
}

export interface AddressResponse {
  street: string
  city: string
  country: string
  latitude: number
  longitude: number
}

/** Resultado del autocompletado — combina catálogo propio con sugerencias externas. */
export interface VenueSearchResult {
  existingVenueId: string | null
  externalPlaceId: string
  name: string
  street: string
  city: string
  country: string
  latitude: number
  longitude: number
  alreadyInCatalog: boolean
}

export interface VenueProfilePayload {
  contactName?: string
  contactPhone?: string
  contactEmail?: string
  internalNotes?: string
  tags?: string[]
}

export type VenueProfileResponse = VenueProfilePayload

export type CapacityLayout = "STANDING" | "SEATED" | "MIXED"

export interface CapacityConfigurationPayload {
  code: string    // identificador único dentro del recinto, p.ej. "PISTA"
  label: string   // nombre visible, p.ej. "Pista"
  layout: CapacityLayout
  maxCapacity: number
}

// El backend no asigna id propio — el código es el identificador dentro del recinto.
export type CapacityConfigurationResponse = CapacityConfigurationPayload

export const DAYS_OF_WEEK = [
  "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY",
] as const

export interface CurfewPayload {
  hardCutoff: string          // LocalTime como "HH:mm" (o "HH:mm:ss")
  maxDecibels: number
  restrictedDays: string[]    // ["FRIDAY", "SATURDAY", …]
  notes?: string
}

export type CurfewResponse = CurfewPayload

export interface EvacuationPlanPayload {
  documentAssetId: string
  certifiedCapacity?: number
  lastReviewedAt: string      // fecha ISO "YYYY-MM-DD"
  reviewedBy?: string
}

export type EvacuationPlanResponse = EvacuationPlanPayload

export type LicenseType = "SPECTACLE_PUBLIC" | "NOISE_PERMIT" | "ALCOHOL_SERVICE" | "FIRE_SAFETY" | "OTHER"

export interface LicensePayload {
  licenseNumber: string
  type: LicenseType
  issuingAuthority: string
  validFrom: string    // fecha ISO
  validUntil: string   // fecha ISO
}

export interface LicenseResponse extends LicensePayload {
  currentlyValid: boolean
}

export interface LoadingDockPayload {
  accessHeightMeters?: number
  accessWidthMeters?: number
  maxVehicleWeightKg?: number
  windowStart: string   // LocalTime "HH:mm"
  windowEnd: string     // LocalTime "HH:mm"
  dockCount?: number
  notes?: string
}

export type LoadingDockResponse = LoadingDockPayload

/** PENDING_VERIFICATION = ficha aún no revisada por Gresk; VERIFIED = solo la edita el equipo de Gresk. */
export type VerificationStatus = "PENDING_VERIFICATION" | "VERIFIED"

export interface VenueResponse {
  id: string
  createdByPromoterId: string
  externalPlaceId: string | null
  name: string
  address: AddressResponse
  capacityConfigurations: CapacityConfigurationResponse[]
  curfewPolicy: CurfewResponse | null
  evacuationPlan: EvacuationPlanResponse | null
  licenses: LicenseResponse[]
  loadingDockSpec: LoadingDockResponse | null
  active: boolean
  verificationStatus: VerificationStatus
  verifiedAt: string | null
  createdAt: string
  updatedAt: string
}

// ── Helper de error ──────────────────────────────────────────────────────────

async function throwApiError(res: Response, fallback: string): Promise<never> {
  throw await apiError(res, fallback)
}

// ── Recintos ─────────────────────────────────────────────────────────────────

export async function createVenue(payload: VenuePayload): Promise<VenueResponse> {
  const res = await authedFetch("/api/v1/venues", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al registrar el recinto")
  return res.json()
}

/** El catálogo entero, en orden alfabético: es el mismo para todas las promotoras. */
export async function getVenues(params?: { q?: string }): Promise<VenueResponse[]> {
  return allPages(async (page, size) => {
    const qs = new URLSearchParams({ q: params?.q ?? "", page: String(page), size: String(size) })
    const res = await authedFetch(`/api/v1/venues?${qs}`)
    if (!res.ok) await throwApiError(res, "Error al cargar los recintos")
    return res.json() as Promise<PageResponse<VenueResponse>>
  })
}

/** Solo ADMIN: marca la ficha técnica como revisada por Gresk y la bloquea para las promotoras. */
export async function verifyVenue(id: string): Promise<VenueResponse> {
  const res = await authedFetch(`/api/v1/venues/${id}/verify`, { method: "POST" })
  if (!res.ok) await throwApiError(res, "Error al verificar el recinto")
  return res.json()
}

export async function getVenue(id: string): Promise<VenueResponse> {
  const res = await authedFetch(`/api/v1/venues/${id}`)
  if (!res.ok) await throwApiError(res, "Recinto no encontrado")
  return res.json()
}

/** Autocompletado de alta: combina el catálogo de Gresk con sugerencias de Google Places. */
export async function searchVenues(q: string): Promise<VenueSearchResult[]> {
  const res = await authedFetch(`/api/v1/venues/search?q=${encodeURIComponent(q)}`)
  if (!res.ok) await throwApiError(res, "Error al buscar recintos")
  return res.json()
}

// ── Perfil privado del promotor sobre un recinto ────────────────────────────

export async function getVenueProfile(venueId: string): Promise<VenueProfileResponse | null> {
  const res = await authedFetch(`/api/v1/venues/${venueId}/profile`)
  if (res.status === 404) return null
  if (!res.ok) await throwApiError(res, "Error al cargar el perfil del recinto")
  return res.json()
}

export async function updateVenueProfile(
  venueId: string,
  payload: VenueProfilePayload,
): Promise<VenueProfileResponse> {
  const res = await authedFetch(`/api/v1/venues/${venueId}/profile`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al guardar el perfil del recinto")
  return res.json()
}

export async function addCapacityConfiguration(
  venueId: string,
  payload: CapacityConfigurationPayload,
): Promise<VenueResponse> {
  const res = await authedFetch(`/api/v1/venues/${venueId}/capacity-configurations`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al añadir el aforo")
  return res.json()
}

export async function updateCurfew(venueId: string, payload: CurfewPayload): Promise<VenueResponse> {
  const res = await authedFetch(`/api/v1/venues/${venueId}/curfew`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al guardar el curfew")
  return res.json()
}

export async function updateEvacuationPlan(venueId: string, payload: EvacuationPlanPayload): Promise<VenueResponse> {
  const res = await authedFetch(`/api/v1/venues/${venueId}/evacuation-plan`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al guardar el plan de evacuación")
  return res.json()
}

export async function updateLicense(venueId: string, payload: LicensePayload): Promise<VenueResponse> {
  const res = await authedFetch(`/api/v1/venues/${venueId}/license`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al guardar la licencia")
  return res.json()
}

export async function updateLoadingDock(venueId: string, payload: LoadingDockPayload): Promise<VenueResponse> {
  const res = await authedFetch(`/api/v1/venues/${venueId}/loading-dock`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) await throwApiError(res, "Error al guardar carga/descarga")
  return res.json()
}
