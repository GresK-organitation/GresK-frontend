import { ApiError, apiError, authedFetch, request } from "./client"
import { allPages } from "./page"
import type {
  CreateTourPayload,
  CrewMemberPayload,
  CrewMemberResponse,
  ItineraryResponse,
  ItinerarySegmentPayload,
  RoomAssignmentPayload,
  RoomingListPayload,
  RoomingListResponse,
  TourBookResponse,
  TourDetailsPayload,
  TourLeg,
  TourReferenceData,
  TourResponse,
  TourStatus,
  TravelPartyMemberPayload,
  TravelPartyResponse,
  UpdateCrewMemberPayload,
} from "./types/logistics"
import type { PageResponse } from "./types/page"

const BASE = "/api/v1/logistics"

// ── Giras ─────────────────────────────────────────────────────────────────────

/** Todas, la que empieza más tarde primero. */
export function getTours(): Promise<TourResponse[]> {
  return listAll(`${BASE}/tours`, "Error al cargar las giras")
}

export async function getTour(id: string): Promise<TourResponse> {
  return request<TourResponse>(`${BASE}/tours/${id}`, "Gira no encontrada")
}

export async function createTour(payload: CreateTourPayload): Promise<TourResponse> {
  return request<TourResponse>(`${BASE}/tours`, "Error al crear la gira", "POST", payload)
}

export async function updateTourDetails(id: string, payload: TourDetailsPayload): Promise<TourResponse> {
  return request<TourResponse>(`${BASE}/tours/${id}`, "Error al guardar la gira", "PUT", payload)
}

/** Sustituye todas las fechas. */
export async function updateTourLegs(id: string, legs: TourLeg[]): Promise<TourResponse> {
  return request<TourResponse>(`${BASE}/tours/${id}/legs`, "Error al guardar las fechas", "PUT", { legs })
}

/** Sustituye todos los contactos y todos los sitios. */
export async function updateTourReferenceData(id: string, data: TourReferenceData): Promise<TourResponse> {
  return request<TourResponse>(`${BASE}/tours/${id}/reference-data`, "Error al guardar los contactos", "PUT", data)
}

/** `reason` solo cuenta al cancelar: se añade a las notas. */
export async function changeTourStatus(id: string, targetStatus: TourStatus, reason?: string): Promise<TourResponse> {
  return request<TourResponse>(`${BASE}/tours/${id}/status`, "Error al cambiar el estado de la gira", "PATCH", { targetStatus, reason })
}

// ── Libro de gira ─────────────────────────────────────────────────────────────

export async function getTourBook(tourId: string): Promise<TourBookResponse> {
  return request<TourBookResponse>(`${BASE}/tours/${tourId}/tour-book`, "Error al cargar el libro de gira")
}

export function downloadTourBookPdf(tourId: string): Promise<void> {
  return download(`${BASE}/tours/${tourId}/tour-book/pdf`, `libro-de-gira-${tourId}.pdf`, "Error al descargar el PDF")
}

// ── Grupo de viaje ────────────────────────────────────────────────────────────

/** `null` si la gira todavía no tiene. */
export function getTravelParty(tourId: string): Promise<TravelPartyResponse | null> {
  return orNull(request<TravelPartyResponse>(`${BASE}/travel-parties/by-tour/${tourId}`, "Error al cargar el grupo de viaje"))
}

export async function createTravelParty(tourId: string): Promise<TravelPartyResponse> {
  return request<TravelPartyResponse>(`${BASE}/travel-parties`, "Error al crear el grupo de viaje", "POST", { tourId })
}

/** Sustituye a todo el grupo. Quien va con su `id` sigue en sus trayectos y en su habitación. */
export async function updateTravelPartyMembers(id: string, members: TravelPartyMemberPayload[]): Promise<TravelPartyResponse> {
  return request<TravelPartyResponse>(`${BASE}/travel-parties/${id}/members`, "Error al guardar el grupo de viaje", "PUT", { members })
}

// ── Trayectos ─────────────────────────────────────────────────────────────────

/** `null` si la gira todavía no tiene. */
export function getItinerary(tourId: string): Promise<ItineraryResponse | null> {
  return orNull(request<ItineraryResponse>(`${BASE}/itineraries/by-tour/${tourId}`, "Error al cargar los trayectos"))
}

export async function createItinerary(tourId: string): Promise<ItineraryResponse> {
  return request<ItineraryResponse>(`${BASE}/itineraries`, "Error al crear el itinerario", "POST", { tourId })
}

/** Sustituye todos los trayectos. */
export async function updateItinerarySegments(id: string, segments: ItinerarySegmentPayload[]): Promise<ItineraryResponse> {
  return request<ItineraryResponse>(`${BASE}/itineraries/${id}/segments`, "Error al guardar los trayectos", "PUT", { segments })
}

// ── Hoteles ───────────────────────────────────────────────────────────────────

/** Por fecha de entrada. */
export function getRoomingLists(tourId: string): Promise<RoomingListResponse[]> {
  return listAll(`${BASE}/rooming-lists/by-tour/${tourId}`, "Error al cargar los hoteles")
}

export async function createRoomingList(tourId: string, payload: RoomingListPayload): Promise<RoomingListResponse> {
  return request<RoomingListResponse>(`${BASE}/rooming-lists`, "Error al añadir el hotel", "POST", { tourId, ...payload })
}

/** Si cambia cuántas habitaciones hay de algún tipo, el reparto se vacía. */
export async function updateRoomingList(id: string, payload: RoomingListPayload): Promise<RoomingListResponse> {
  return request<RoomingListResponse>(`${BASE}/rooming-lists/${id}`, "Error al guardar el hotel", "PUT", payload)
}

/** Reparte según las preferencias de cada persona y sustituye el reparto que hubiera. */
export async function generateRoomAssignments(id: string): Promise<RoomingListResponse> {
  return request<RoomingListResponse>(`${BASE}/rooming-lists/${id}/generate-assignments`, "Error al repartir las habitaciones", "POST")
}

/** Sustituye todo el reparto. */
export async function updateRoomAssignments(id: string, assignments: RoomAssignmentPayload[]): Promise<RoomingListResponse> {
  return request<RoomingListResponse>(`${BASE}/rooming-lists/${id}/assignments`, "Error al guardar el reparto", "PUT", { assignments })
}

export function downloadRoomingListCsv(id: string): Promise<void> {
  return download(`${BASE}/rooming-lists/${id}/export.csv`, `habitaciones-${id}.csv`, "Error al descargar el reparto")
}

// ── Equipo ────────────────────────────────────────────────────────────────────

/** Todo el equipo, también quien está de baja, por nombre. */
export function getCrew(): Promise<CrewMemberResponse[]> {
  return listAll(`${BASE}/crew-members`, "Error al cargar el equipo")
}

export async function createCrewMember(payload: CrewMemberPayload): Promise<CrewMemberResponse> {
  return request<CrewMemberResponse>(`${BASE}/crew-members`, "Error al añadir a la persona", "POST", payload)
}

export async function updateCrewMember(id: string, payload: UpdateCrewMemberPayload): Promise<CrewMemberResponse> {
  return request<CrewMemberResponse>(`${BASE}/crew-members/${id}`, "Error al guardar los datos", "PUT", payload)
}

export async function deactivateCrewMember(id: string): Promise<CrewMemberResponse> {
  return request<CrewMemberResponse>(`${BASE}/crew-members/${id}/deactivate`, "Error al dar de baja", "POST")
}

// ── Comunes ───────────────────────────────────────────────────────────────────

function listAll<T>(path: string, failure: string): Promise<T[]> {
  return allPages((page, size) => request<PageResponse<T>>(`${path}?page=${page}&size=${size}`, failure))
}

async function orNull<T>(response: Promise<T>): Promise<T | null> {
  try {
    return await response
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null
    throw e
  }
}

async function download(path: string, name: string, failure: string): Promise<void> {
  const res = await authedFetch(path)
  if (!res.ok) throw await apiError(res, failure)
  const url = URL.createObjectURL(await res.blob())
  const a = document.createElement("a")
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}
