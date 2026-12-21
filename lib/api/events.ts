import { authedFetch, ApiException, apiError } from "./client"
import type { PassportLevel } from "./passport"

// ── Paginación ────────────────────────────────────────────────────────────────

interface PageResponse<T> {
  content: T[]
  total: number
  page: number
  size: number
}

// ── Tipos ────────────────────────────────────────────────────────────────────

export interface CreateEventPayload {
  title: string
  genres: string[]       // enum MusicGenre: "ROCK", "INDIE", …
  price: number
  currency: string       // "EUR"
  totalCapacity: number
  eventDate: string      // ISO-8601 con timezone: "2026-05-29T22:00:00Z"
  revealAt?: string
  venueId: string        // recinto del catálogo — la dirección se resuelve desde él
  artistIds?: string[]   // UUIDs de Artist del promotor (opcional)
  flashDealEnabled?: boolean
  flashDealHoursThreshold?: number  // horas antes del evento para activar el descuento (min 1)
  flashDealDiscountPercent?: number // porcentaje de descuento (1–99)
}

export interface DiscountPayload {
  /** Precio rebajado: mayor que 0 y menor que el original. */
  price: number
  /** Horas antes del evento en que empieza; null = ya, o al abrir la venta si sigue en borrador. */
  startsHoursBefore: number | null
  /** Cuánto dura; null = hasta que se quite. */
  durationHours: number | null
}

export interface ArtistSummary {
  id: string
  name: string
  imageUrl: string | null
}

export interface EventResponse {
  id: string
  title: string
  promoterId: string
  status: string
  genres: string[]
  description: string | null
  amount: number
  discountedAmount: number | null
  currency: string
  totalCapacity: number
  availableCapacity: number
  eventDate: string
  revealAt: string | null
  createdAt: string
  venueId: string | null
  street: string | null
  city: string | null
  country: string | null
  place: string | null
  /** Nombre de la sala tal y como lo envía el backend (`place` se rellena a partir de él). */
  venue?: string | null
  latitude: number | null
  longitude: number | null
  coverImageUrl: string | null
  artists: ArtistSummary[]
  flashDealEnabled: boolean | null
  flashDealHoursThreshold: number | null
  flashDealDiscountPercent: number | null
  flashDealApplied: boolean | null
  flashDealPrice: number | null
  flashDealDurationHours: number | null
  flashDealEndsAt: string | null
  earlyAccessEnabled: boolean | null
  earlyAccessMinLevel: string | null
  earlyAccessQuota: number | null
}

/** El backend envía la sala como `venue`; el resto de la app lee `place`. */
function withPlace<T extends EventResponse>(e: T): T {
  return e.place ? e : { ...e, place: e.venue ?? null }
}

/** Un evento puede tener varios géneros — junta los primeros para mostrar en una línea. */
export function formatGenres(genres: string[] | null | undefined, max = 2): string {
  if (!genres || genres.length === 0) return ""
  const shown = genres.slice(0, max).join(" · ")
  const rest = genres.length - max
  return rest > 0 ? `${shown} +${rest}` : shown
}

// ── Crear evento (DRAFT) ─────────────────────────────────────────────────────

export async function createEvent(payload: CreateEventPayload, coverImage?: File): Promise<EventResponse> {
  const formData = new FormData()
  formData.append(
    "data",
    new Blob([JSON.stringify(payload)], { type: "application/json" })
  )
  if (coverImage) {
    formData.append("coverImage", coverImage)
  }

  const res = await authedFetch("/api/v1/events", {
    method: "POST",
    body: formData,
    // No establecer Content-Type manualmente — el browser lo pone con el boundary
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al crear el evento")
  }
  return withPlace(await res.json())
}
// ── Editar evento (completar ficha tras open-sales de un Show) ───────────────

export interface UpdateEventPayload {
  title?: string
  description?: string
  genres?: string[]
  venueId?: string        // omitido = no tocar el recinto
  eventDate?: string      // ISO-8601; omitido = no tocar la fecha
  price?: number
  totalCapacity?: number
  artistIds?: string[]
}

export async function updateEvent(
  id: string,
  payload: UpdateEventPayload,
  coverImage?: File,
): Promise<EventResponse> {
  const formData = new FormData()
  formData.append(
    "data",
    new Blob([JSON.stringify(payload)], { type: "application/json" })
  )
  if (coverImage) {
    formData.append("coverImage", coverImage)
  }

  const res = await authedFetch(`/api/v1/events/${id}`, {
    method: "PUT",
    body: formData,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al actualizar el evento")
  }
  return withPlace(await res.json())
}

// ── Publicar evento ──────────────────────────────────────────────────────────

export async function publishEvent(id: string): Promise<EventResponse> {
  const res = await authedFetch(`/api/v1/events/${id}/publish`, { method: "PUT" })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al publicar el evento")
  }
  return withPlace(await res.json())
}

// ── Obtener evento por ID ─────────────────────────────────────────────────────

export async function getEvent(id: string): Promise<EventResponse> {
  const res = await authedFetch(`/api/v1/events/${id}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Evento no encontrado")
  }
  return withPlace(await res.json())
}

// ── Eventos de última hora ───────────────────────────────────────────────────

export async function getLastMinuteEvents(): Promise<EventResponse[]> {
  const res = await authedFetch("/api/v1/events/last-minute")
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar eventos de última hora")
  }
  return ((await res.json()) as EventResponse[]).map(withPlace)
}

// ── Listar todos los eventos ─────────────────────────────────────────────────

export async function getEvents(params?: {
  genre?: string
  city?: string
  dateFrom?: string
  dateTo?: string
  minPrice?: number
  maxPrice?: number
  artistName?: string
  /** Texto libre: título, artista, sala o ciudad. */
  q?: string
  page?: number
  size?: number
}): Promise<EventResponse[]> {
  const qs = new URLSearchParams()
  if (params?.genre) qs.set("genre", params.genre)
  if (params?.city) qs.set("city", params.city)
  if (params?.dateFrom) qs.set("dateFrom", params.dateFrom)
  if (params?.dateTo) qs.set("dateTo", params.dateTo)
  if (params?.minPrice != null) qs.set("minPrice", String(params.minPrice))
  if (params?.maxPrice != null) qs.set("maxPrice", String(params.maxPrice))
  if (params?.artistName) qs.set("artistName", params.artistName)
  if (params?.q) qs.set("q", params.q)
  qs.set("page", String(params?.page ?? 0))
  qs.set("size", String(params?.size ?? 50))

  const res = await authedFetch(`/api/v1/events?${qs.toString()}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar eventos")
  }
  const page: PageResponse<EventResponse> = await res.json()
  return page.content.map(withPlace)
}

// ── Descuento ────────────────────────────────────────────────────────────────

export async function setDiscount(id: string, payload: DiscountPayload): Promise<EventResponse> {
  const res = await authedFetch(`/api/v1/events/${id}/discount`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al guardar el descuento")
  }
  return withPlace(await res.json())
}

/** Quita el descuento, activo o programado, y vuelve al precio original. */
export async function removeDiscount(id: string): Promise<EventResponse> {
  const res = await authedFetch(`/api/v1/events/${id}/discount`, { method: "DELETE" })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al quitar el descuento")
  }
  return withPlace(await res.json())
}

// ── Early Access (Pasaporte Digital) ─────────────────────────────────────────

export interface EarlyAccessPayload {
  enabled: boolean
  minLevel: PassportLevel
  quota: number
}

export async function updateEarlyAccess(id: string, payload: EarlyAccessPayload): Promise<EventResponse> {
  const res = await authedFetch(`/api/v1/events/${id}/early-access`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al configurar el Early Access")
  }
  return withPlace(await res.json())
}

// ── Calendar ─────────────────────────────────────────────────────────────────

export interface CalendarEventResponse {
  id: string
  title: string
  eventDate: string
  status: string
  soldPercentage: number
  genre: string
  city: string | null
  venue: string | null
}

export interface CalendarEventsResponse {
  events: CalendarEventResponse[]
  totalCount: number
}

export interface HeatmapDayResponse {
  date: string
  eventCount: number
  avgOccupationPercentage: number
}

export interface HeatmapResponse {
  year: number
  month: number
  days: HeatmapDayResponse[]
}

export async function getCalendarEvents(
  from: string,
  to: string
): Promise<CalendarEventsResponse> {
  const res = await authedFetch(`/api/v1/events/calendar?from=${from}&to=${to}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar el calendario")
  }
  return res.json()
}

export async function getCalendarHeatmap(
  year: number,
  month: number
): Promise<HeatmapResponse> {
  const res = await authedFetch(
    `/api/v1/events/calendar/heatmap?year=${year}&month=${month}`
  )
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar el heatmap")
  }
  return res.json()
}

// ── Ticket purchase ───────────────────────────────────────────────────────────

export interface TicketPurchaseResponse {
  id: string
  eventId: string
  status: string       // "PURCHASED"
  qrCode: string
  purchasedAt: string  // ISO-8601
  /** `SIMULATED` = demo: no se ha cobrado nada. */
  paymentMode: "SIMULATED" | "LIVE"
}

/** Pantalla de confirmación de la compra. */
export function purchasedTicketHref(ticket: TicketPurchaseResponse): string {
  const demo = ticket.paymentMode === "SIMULATED" ? "&pago=simulado" : ""
  return `/tickets/${ticket.id}?eventId=${ticket.eventId}${demo}`
}

/**
 * `recommendationId` es opaco y no bloqueante: si viene de una recomendación de
 * un tastemaker (feed, perfil de creador, widget embebido) se propaga para dar
 * atribución, pero si el id no existe, no está publicada o no corresponde a
 * este evento, la compra se completa igual sin registrar atribución.
 */
export async function purchaseTicket(
  eventId: string,
  recommendationId?: string,
): Promise<TicketPurchaseResponse> {
  const res = await authedFetch("/api/v1/tickets", {
    method: "POST",
    body: JSON.stringify(recommendationId ? { eventId, recommendationId } : { eventId }),
  })
  if (!res.ok) throw await apiError(res, "No se pudo completar la compra.")
  return res.json()
}

// ── Ventas por día (promotora) ───────────────────────────────────────────────

export interface SalesDayPoint {
  date: string        // YYYY-MM-DD (Europe/Madrid)
  sold: number
  cumulative: number
}

export interface EventSalesTimeline {
  eventId: string
  capacity: number
  totalSold: number
  /** Precio original del evento. Lo cobrado de verdad está en `revenue` y `prices`. */
  unitPrice: number
  currency: string
  eventDate: string | null
  /** Desde la primera venta hasta hoy, con los días sin ventas a 0. Vacío si aún no hay ventas. */
  days: SalesDayPoint[]
  /** Suma de lo que se pagó por cada entrada. */
  revenue: number
  /** Ventas agrupadas por precio pagado, en orden de primera venta. */
  prices: { price: number; firstSoldOn: string; sold: number; revenue: number }[]
}

export async function getEventSalesTimeline(eventId: string): Promise<EventSalesTimeline> {
  const res = await authedFetch(`/api/v1/events/${eventId}/sales-timeline`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar las ventas por día")
  }
  return res.json()
}
