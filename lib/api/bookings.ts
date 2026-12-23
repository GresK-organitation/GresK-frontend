import { authedFetch, apiError } from "./client"
import { allPages, type PageResponse } from "./page"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type BookingStatus = "HOLD_1" | "HOLD_2" | "CONFIRMED" | "EXPIRED" | "CANCELLED"
export type HoldLevel = "HOLD_1" | "HOLD_2"

// ── Value objects ─────────────────────────────────────────────────────────────

export interface VenueInput {
  venueId: string | null
  venueName: string
  country: string
  region: string | null
  city: string
  radiusKm: number | null
}

export interface ExclusivityInput {
  country: string
  region: string | null
  city: string | null
  radiusKm: number | null
  daysBefore: number
  daysAfter: number
}

export type MilestoneType = "PAYMENT" | "LICENSE" | "RIDER_SUBMISSION" | "MARKETING_CAMPAIGN" | "CUSTOM"

export interface MilestoneBlueprint {
  type: MilestoneType
  title: string
  offsetDays: number
}

export interface MilestoneResponse {
  milestoneId: string
  type: MilestoneType
  title: string
  offsetDays: number
  dueDate: string
  status: "PENDING" | "COMPLETED" | "SKIPPED"
  completedAt: string | null
  notes: string | null
}

/** Otra fecha del mismo artista con la que chocaría. */
export interface ExclusivityConflict {
  conflictingBookingId: string
  venueName: string
  eventDate: string
}

export type DaySheetItemType =
  | "LOAD_IN" | "SOUNDCHECK" | "CATERING" | "DOORS" | "SUPPORT_SET" | "HEADLINE_SET" | "CURFEW" | "LOAD_OUT" | "CUSTOM"

/** La hoja de ruta. `showDate` es "2027-03-05" y las horas, "18:30". */
export interface DaySheet {
  showDate: string
  entries: { time: string; type: DaySheetItemType; label: string; notes: string | null }[]
}

// ── Response shapes ───────────────────────────────────────────────────────────

export interface BookingResponse {
  id: string
  artistId: string
  artistName: string | null
  venueId: string | null
  venueName: string
  venueCountry: string
  venueRegion: string | null
  venueCity: string
  venueRadiusKm: number | null
  eventDate: string
  status: BookingStatus
  holdExpiresAt: string | null
  milestones: MilestoneResponse[]
  daySheet: DaySheet | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

/** Las fechas de una sala. */
export interface VenueGanttRow {
  venueId: string | null
  venueName: string
  bars: { bookingId: string; artistName: string | null; start: string; end: string; status: BookingStatus }[]
}

// ── Request shapes ────────────────────────────────────────────────────────────

export interface CreateHoldPayload {
  artistId: string
  venue: VenueInput
  eventDate: string
  holdLevel: HoldLevel
  holdExpiresAt: string
  milestoneBlueprints: MilestoneBlueprint[]
  exclusivity: ExclusivityInput
  forceIgnoreConflicts?: boolean
}

export interface ExclusivityCheckPayload {
  artistId: string
  venue: VenueInput
  eventDate: string
  daysBefore: number
  daysAfter: number
}

export interface GetBookingsFilters {
  from?: string
  to?: string
  status?: BookingStatus
}

export interface GetVenueGanttFilters {
  from: string
  to: string
  venueId?: string
}

// ── Holds ─────────────────────────────────────────────────────────────────────

export async function createHold(payload: CreateHoldPayload): Promise<BookingResponse> {
  const res = await authedFetch("/api/v1/bookings/holds", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al crear la reserva")
  }
  return res.json()
}

export async function getBooking(id: string): Promise<BookingResponse> {
  const res = await authedFetch(`/api/v1/bookings/${id}`)
  if (!res.ok) {
    throw await apiError(res, "Reserva no encontrada")
  }
  return res.json()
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
    const res = await authedFetch(`/api/v1/bookings?${qs.toString()}`)
    if (!res.ok) {
      throw await apiError(res, "Error al cargar las reservas")
    }
    return res.json() as Promise<PageResponse<BookingResponse>>
  })
}

/** `newHoldExpiresAt` es obligatoria al pasar a segunda opción. */
export async function promoteBooking(
  id: string,
  target: { targetStatus: "HOLD_2"; newHoldExpiresAt: string } | { targetStatus: "CONFIRMED" },
): Promise<BookingResponse> {
  const res = await authedFetch(`/api/v1/bookings/${id}/promote`, {
    method: "PATCH",
    body: JSON.stringify(target),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al subir de nivel la reserva")
  }
  return res.json()
}

export async function cancelBooking(id: string): Promise<BookingResponse> {
  const res = await authedFetch(`/api/v1/bookings/${id}/cancel`, { method: "POST" })
  if (!res.ok) {
    throw await apiError(res, "Error al cancelar la reserva")
  }
  return res.json()
}

export async function rescheduleBooking(id: string, newEventDate: string): Promise<BookingResponse> {
  const res = await authedFetch(`/api/v1/bookings/${id}/reschedule`, {
    method: "PATCH",
    body: JSON.stringify({ newEventDate }),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al reprogramar la reserva")
  }
  return res.json()
}

// ── Exclusividad ──────────────────────────────────────────────────────────────

export async function checkExclusivity(
  payload: ExclusivityCheckPayload,
): Promise<ExclusivityConflict[]> {
  const res = await authedFetch("/api/v1/bookings/exclusivity/check", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al comprobar la exclusividad")
  }
  return res.json()
}

// ── Milestones ────────────────────────────────────────────────────────────────

export async function completeMilestone(
  bookingId: string,
  milestoneId: string,
): Promise<BookingResponse> {
  const res = await authedFetch(
    `/api/v1/bookings/${bookingId}/milestones/${milestoneId}/complete`,
    { method: "PATCH" },
  )
  if (!res.ok) {
    throw await apiError(res, "Error al completar el hito")
  }
  return res.json()
}

export async function skipMilestone(
  bookingId: string,
  milestoneId: string,
): Promise<BookingResponse> {
  const res = await authedFetch(
    `/api/v1/bookings/${bookingId}/milestones/${milestoneId}/skip`,
    { method: "PATCH" },
  )
  if (!res.ok) {
    throw await apiError(res, "Error al omitir el hito")
  }
  return res.json()
}

// ── Gantt / Timeline / Day sheet ──────────────────────────────────────────────

export async function getVenueGantt(filters: GetVenueGanttFilters): Promise<VenueGanttRow[]> {
  const qs = new URLSearchParams({ from: filters.from, to: filters.to })
  if (filters.venueId) qs.set("venueId", filters.venueId)
  const res = await authedFetch(`/api/v1/bookings/venues/gantt?${qs.toString()}`)
  if (!res.ok) {
    throw await apiError(res, "Error al cargar el Gantt")
  }
  return res.json()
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
  const res = await authedFetch(`/api/v1/bookings/${id}/day-sheet`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al actualizar el day sheet")
  }
  return res.json()
}
