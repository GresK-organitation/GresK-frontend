import { apiError, authedFetch, request } from "./client"
import { allPages } from "./page"
import type {
  CalendarEventsResponse,
  CreateEventPayload,
  DiscountPayload,
  EarlyAccessPayload,
  EventResponse,
  EventSalesTimeline,
  HeatmapResponse,
  TicketPurchaseResponse,
  UpdateEventPayload,
} from "./types/event"
import type { PageResponse } from "./types/page"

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
    throw await apiError(res, "Error al crear el evento")
  }
  return withPlace(await res.json())
}

/** El IVA que lleva dentro el precio de la entrada, en %. */
export async function changeTicketVat(id: string, rate: number): Promise<EventResponse> {
  return request<EventResponse>(`/api/v1/events/${id}/ticket-vat`, "No se pudo cambiar el IVA de la entrada", "PUT", { rate })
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
    throw await apiError(res, "Error al actualizar el evento")
  }
  return withPlace(await res.json())
}

// ── Publicar evento ──────────────────────────────────────────────────────────

export async function publishEvent(id: string): Promise<EventResponse> {
  const res = await authedFetch(`/api/v1/events/${id}/publish`, { method: "PUT" })
  if (!res.ok) {
    throw await apiError(res, "Error al publicar el evento")
  }
  return withPlace(await res.json())
}

// ── Obtener evento por ID ─────────────────────────────────────────────────────

export async function getEvent(id: string): Promise<EventResponse> {
  const res = await authedFetch(`/api/v1/events/${id}`)
  if (!res.ok) {
    throw await apiError(res, "Evento no encontrado")
  }
  return withPlace(await res.json())
}

// ── Eventos de última hora ───────────────────────────────────────────────────

export async function getLastMinuteEvents(): Promise<EventResponse[]> {
  const events = await allPages<EventResponse>(async (page, size) => {
    const res = await authedFetch(`/api/v1/events/last-minute?page=${page}&size=${size}`)
    if (!res.ok) {
      throw await apiError(res, "Error al cargar eventos de última hora")
    }
    return res.json()
  })
  return events.map(withPlace)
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
    throw await apiError(res, "Error al cargar eventos")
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
    throw await apiError(res, "Error al guardar el descuento")
  }
  return withPlace(await res.json())
}

/** Quita el descuento, activo o programado, y vuelve al precio original. */
export async function removeDiscount(id: string): Promise<EventResponse> {
  const res = await authedFetch(`/api/v1/events/${id}/discount`, { method: "DELETE" })
  if (!res.ok) {
    throw await apiError(res, "Error al quitar el descuento")
  }
  return withPlace(await res.json())
}

export async function updateEarlyAccess(id: string, payload: EarlyAccessPayload): Promise<void> {
  await request(`/api/v1/events/${id}/early-access`, "Error al configurar el Acceso anticipado", "PUT", payload)
}

export async function getCalendarEvents(
  from: string,
  to: string
): Promise<CalendarEventsResponse> {
  return request<CalendarEventsResponse>(`/api/v1/events/calendar?from=${from}&to=${to}`, "Error al cargar el calendario")
}

export async function getCalendarHeatmap(
  year: number,
  month: number
): Promise<HeatmapResponse> {
  return request<HeatmapResponse>(`/api/v1/events/calendar/heatmap?year=${year}&month=${month}`, "Error al cargar el heatmap")
}

/** Pantalla de confirmación de la compra. */
export function purchasedTicketHref(ticket: TicketPurchaseResponse): string {
  const demo = ticket.paymentMode === "SIMULATED" ? "&pago=simulado" : ""
  return `/my-tickets/${ticket.id}?eventId=${ticket.eventId}${demo}`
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
  return request<TicketPurchaseResponse>("/api/v1/tickets", "No se pudo completar la compra.", "POST", recommendationId ? { eventId, recommendationId } : { eventId })
}

export async function getEventSalesTimeline(eventId: string): Promise<EventSalesTimeline> {
  return request<EventSalesTimeline>(`/api/v1/events/${eventId}/sales-timeline`, "Error al cargar las ventas por día")
}
