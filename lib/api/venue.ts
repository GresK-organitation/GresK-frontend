import { apiError, authedFetch, request } from "./client"
import { allPages } from "./page"
import type { PageResponse } from "./types/page"
import type {
  CapacityConfigurationPayload,
  CurfewPayload,
  EvacuationPlanPayload,
  LicensePayload,
  LoadingDockPayload,
  VenuePayload,
  VenueProfilePayload,
  VenueProfileResponse,
  VenueResponse,
  VenueSearchResult,
  VenueSummary,
} from "./types/venue"

// ── Helper de error ──────────────────────────────────────────────────────────
// ── Recintos ─────────────────────────────────────────────────────────────────

export async function createVenue(payload: VenuePayload): Promise<VenueResponse> {
  return request<VenueResponse>("/api/v1/venues", "Error al registrar el recinto", "POST", payload)
}

/** El catálogo entero, en orden alfabético: es el mismo para todas las promotoras. */
export async function getVenues(params?: { q?: string }): Promise<VenueResponse[]> {
  return allPages(async (page, size) => {
    const qs = new URLSearchParams({ q: params?.q ?? "", page: String(page), size: String(size) })
    return request<PageResponse<VenueResponse>>(`/api/v1/venues?${qs}`, "Error al cargar los recintos")
  })
}

/** Solo ADMIN: marca la ficha técnica como revisada por Gresk y la bloquea para las promotoras. */
export async function verifyVenue(id: string): Promise<VenueResponse> {
  return request<VenueResponse>(`/api/v1/venues/${id}/verify`, "Error al verificar el recinto", "POST")
}

export async function getVenue(id: string): Promise<VenueResponse> {
  return request<VenueResponse>(`/api/v1/venues/${id}`, "Recinto no encontrado")
}

/** Nombre y dirección: es lo único de una sala que puede pedir un fan. */
export async function getVenueSummary(id: string): Promise<VenueSummary> {
  return request<VenueSummary>(`/api/v1/venues/${id}/summary`, "Recinto no encontrado")
}

/** Autocompletado de alta: combina el catálogo de Gresk con sugerencias de Google Places. */
export async function searchVenues(q: string): Promise<VenueSearchResult[]> {
  return request<VenueSearchResult[]>(`/api/v1/venues/search?q=${encodeURIComponent(q)}`, "Error al buscar recintos")
}

// ── Perfil privado del promotor sobre un recinto ────────────────────────────

export async function getVenueProfile(venueId: string): Promise<VenueProfileResponse | null> {
  const res = await authedFetch(`/api/v1/venues/${venueId}/profile`)
  if (res.status === 404) return null
  if (!res.ok) throw await apiError(res, "Error al cargar el perfil del recinto")
  return res.json()
}

export async function updateVenueProfile(
  venueId: string,
  payload: VenueProfilePayload,
): Promise<VenueProfileResponse> {
  return request<VenueProfileResponse>(`/api/v1/venues/${venueId}/profile`, "Error al guardar el perfil del recinto", "PUT", payload)
}

export async function addCapacityConfiguration(
  venueId: string,
  payload: CapacityConfigurationPayload,
): Promise<VenueResponse> {
  return request<VenueResponse>(`/api/v1/venues/${venueId}/capacity-configurations`, "Error al añadir el aforo", "POST", payload)
}

export async function updateCurfew(venueId: string, payload: CurfewPayload): Promise<VenueResponse> {
  return request<VenueResponse>(`/api/v1/venues/${venueId}/curfew`, "Error al guardar la hora límite", "PUT", payload)
}

export async function updateEvacuationPlan(venueId: string, payload: EvacuationPlanPayload): Promise<VenueResponse> {
  return request<VenueResponse>(`/api/v1/venues/${venueId}/evacuation-plan`, "Error al guardar el plan de evacuación", "PUT", payload)
}

export async function updateLicense(venueId: string, payload: LicensePayload): Promise<VenueResponse> {
  return request<VenueResponse>(`/api/v1/venues/${venueId}/license`, "Error al guardar la licencia", "PUT", payload)
}

export async function updateLoadingDock(venueId: string, payload: LoadingDockPayload): Promise<VenueResponse> {
  return request<VenueResponse>(`/api/v1/venues/${venueId}/loading-dock`, "Error al guardar carga/descarga", "PUT", payload)
}
