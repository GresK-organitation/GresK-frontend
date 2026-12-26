import { apiError, authedFetch, request } from "./client"
import { allPages } from "./page"
import type {
  BookingResponse,
  CreateHoldPayload,
  DaySheet,
  ExclusivityCheckPayload,
  ExclusivityConflict,
  GetBookingsFilters,
  GetVenueGanttFilters,
  VenueGanttRow,
} from "./types/booking"
import type { PageResponse } from "./types/page"

// ── Holds ─────────────────────────────────────────────────────────────────────

export async function createHold(payload: CreateHoldPayload): Promise<BookingResponse> {
  return request<BookingResponse>("/api/v1/bookings/holds", "Error al crear la reserva", "POST", payload)
}

export async function getBooking(id: string): Promise<BookingResponse> {
  return request<BookingResponse>(`/api/v1/bookings/${id}`, "Reserva no encontrada")
}

export async function getBookings(filters?: GetBookingsFilters): Promise<BookingResponse[]> {
  // El backend exige `from` y `to`; sin ellos responde con un error que acaba como 403. Por defecto: desde hace un año
  // hasta dentro de dos, para que "Reservas de fecha" muestre todo lo vigente sin pedir un rango.
  const DAY_MS = 86_400_000
  const qs = new URLSearchParams()
  qs.set("from", filters?.from ?? new Date(Date.now() - 365 * DAY_MS).toISOString())
  qs.set("to", filters?.to ?? new Date(Date.now() + 730 * DAY_MS).toISOString())
  if (filters?.status) qs.set("status", filters.status)
  return allPages<BookingResponse>(async (page, size) => {
    qs.set("page", String(page))
    qs.set("size", String(size))
    return request<PageResponse<BookingResponse>>(`/api/v1/bookings?${qs.toString()}`, "Error al cargar las reservas")
  })
}

/** `newHoldExpiresAt` es obligatoria al pasar a segunda opción. */
export async function promoteBooking(
  id: string,
  target: { targetStatus: "HOLD_2"; newHoldExpiresAt: string } | { targetStatus: "CONFIRMED" },
): Promise<BookingResponse> {
  return request<BookingResponse>(`/api/v1/bookings/${id}/promote`, "Error al subir de nivel la reserva", "PATCH", target)
}

export async function cancelBooking(id: string): Promise<BookingResponse> {
  return request<BookingResponse>(`/api/v1/bookings/${id}/cancel`, "Error al cancelar la reserva", "POST")
}

export async function rescheduleBooking(id: string, newEventDate: string): Promise<BookingResponse> {
  return request<BookingResponse>(`/api/v1/bookings/${id}/reschedule`, "Error al reprogramar la reserva", "PATCH", { newEventDate })
}

// ── Exclusividad ──────────────────────────────────────────────────────────────

export async function checkExclusivity(
  payload: ExclusivityCheckPayload,
): Promise<ExclusivityConflict[]> {
  return request<ExclusivityConflict[]>("/api/v1/bookings/exclusivity/check", "Error al comprobar la exclusividad", "POST", payload)
}

// ── Milestones ────────────────────────────────────────────────────────────────

export async function completeMilestone(
  bookingId: string,
  milestoneId: string,
): Promise<BookingResponse> {
  return request<BookingResponse>(`/api/v1/bookings/${bookingId}/milestones/${milestoneId}/complete`, "Error al completar el hito", "PATCH")
}

export async function skipMilestone(
  bookingId: string,
  milestoneId: string,
): Promise<BookingResponse> {
  return request<BookingResponse>(`/api/v1/bookings/${bookingId}/milestones/${milestoneId}/skip`, "Error al omitir el hito", "PATCH")
}

// ── Gantt / Timeline / Day sheet ──────────────────────────────────────────────

export async function getVenueGantt(filters: GetVenueGanttFilters): Promise<VenueGanttRow[]> {
  const qs = new URLSearchParams({ from: filters.from, to: filters.to })
  if (filters.venueId) qs.set("venueId", filters.venueId)
  return request<VenueGanttRow[]>(`/api/v1/bookings/venues/gantt?${qs.toString()}`, "Error al cargar el calendario por recinto")
}

/** `null` si la reserva todavía no tiene. */
export async function getDaySheet(id: string): Promise<DaySheet | null> {
  const res = await authedFetch(`/api/v1/bookings/${id}/day-sheet`)
  if (res.status === 404) return null
  if (!res.ok) {
    throw await apiError(res, "Error al cargar el day sheet")
  }
  return res.json()
}

export async function updateDaySheet(
  id: string,
  payload: DaySheet,
): Promise<BookingResponse> {
  return request<BookingResponse>(`/api/v1/bookings/${id}/day-sheet`, "Error al actualizar el day sheet", "PUT", payload)
}
