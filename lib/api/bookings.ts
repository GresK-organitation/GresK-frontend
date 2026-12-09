import { authedFetch, ApiException } from "./client"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type BookingStatus = "HOLD_1" | "HOLD_2" | "CONFIRMED" | "CANCELLED"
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

// El backend no da una lista cerrada de tipos de hito (el spec solo ejemplifica
// PAYMENT y RIDER_SUBMISSION) — se tipa como string abierto a propósito.
export interface MilestoneBlueprint {
  type: string
  title: string
  offsetDays: number
}

export interface MilestoneResponse {
  id: string
  type: string
  title: string
  dueDate: string
  completed: boolean
  skipped: boolean
  completedAt: string | null
  skippedAt: string | null
}

export interface ExclusivityConflict {
  bookingId: string
  artistName: string
  eventDate: string
  venueName: string | null
  city: string | null
}

// ── Response shapes ───────────────────────────────────────────────────────────

export interface BookingResponse {
  id: string
  artistId: string
  artistName: string | null
  venueId: string | null
  venueName: string
  country: string
  region: string | null
  city: string
  radiusKm: number | null
  eventDate: string
  status: BookingStatus
  holdExpiresAt: string | null
  milestones: MilestoneResponse[]
  daySheet: Record<string, unknown> | null
  createdAt: string
  updatedAt: string
}

export interface ExclusivityCheckResponse {
  hasConflicts: boolean
  conflicts: ExclusivityConflict[]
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
  exclusivity: ExclusivityInput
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
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al crear la reserva")
  }
  return res.json()
}

export async function getBooking(id: string): Promise<BookingResponse> {
  const res = await authedFetch(`/api/v1/bookings/${id}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Reserva no encontrada")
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
  const res = await authedFetch(`/api/v1/bookings?${qs.toString()}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar las reservas")
  }
  return res.json()
}

export async function promoteBooking(id: string): Promise<BookingResponse> {
  const res = await authedFetch(`/api/v1/bookings/${id}/promote`, { method: "PATCH" })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al subir de nivel la reserva")
  }
  return res.json()
}

export async function cancelBooking(id: string): Promise<BookingResponse> {
  const res = await authedFetch(`/api/v1/bookings/${id}/cancel`, { method: "POST" })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cancelar la reserva")
  }
  return res.json()
}

export async function rescheduleBooking(id: string, eventDate: string): Promise<BookingResponse> {
  const res = await authedFetch(`/api/v1/bookings/${id}/reschedule`, {
    method: "PATCH",
    body: JSON.stringify({ eventDate }),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al reprogramar la reserva")
  }
  return res.json()
}

// ── Exclusividad ──────────────────────────────────────────────────────────────

export async function checkExclusivity(
  payload: ExclusivityCheckPayload,
): Promise<ExclusivityCheckResponse> {
  const res = await authedFetch("/api/v1/bookings/exclusivity/check", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al comprobar la exclusividad")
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
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al completar el hito")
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
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al omitir el hito")
  }
  return res.json()
}

// ── Gantt / Timeline / Day sheet ──────────────────────────────────────────────

export async function getVenueGantt(filters: GetVenueGanttFilters): Promise<BookingResponse[]> {
  const qs = new URLSearchParams({ from: filters.from, to: filters.to })
  if (filters.venueId) qs.set("venueId", filters.venueId)
  const res = await authedFetch(`/api/v1/bookings/venues/gantt?${qs.toString()}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar el Gantt")
  }
  return res.json()
}

export async function getArtistTimeline(
  artistId: string,
  from: string,
  to: string,
): Promise<BookingResponse[]> {
  const qs = new URLSearchParams({ from, to })
  const res = await authedFetch(`/api/v1/bookings/artists/${artistId}/timeline?${qs.toString()}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar la gira del artista")
  }
  return res.json()
}

export async function getDaySheet(id: string): Promise<Record<string, unknown>> {
  const res = await authedFetch(`/api/v1/bookings/${id}/day-sheet`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar el day sheet")
  }
  return res.json()
}

export async function updateDaySheet(
  id: string,
  payload: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const res = await authedFetch(`/api/v1/bookings/${id}/day-sheet`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al actualizar el day sheet")
  }
  return res.json()
}
