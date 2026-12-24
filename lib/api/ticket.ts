import { apiError, authedFetch, request } from "./client"
import { allPages } from "./page"
import type { PageResponse } from "./types/page"
import type { EventAccessStats, TicketResponse } from "./types/ticket"

/** Lista todas las entradas del usuario autenticado, también las pendientes de pago y las canceladas. */
export async function getUserTickets(): Promise<TicketResponse[]> {
  return allPages<TicketResponse>(async (page, size) => {
    return request<PageResponse<TicketResponse>>(`/api/v1/users/me/tickets?page=${page}&size=${size}`, "Error al cargar las entradas")
  })
}

/**
 * Obtiene la imagen PNG del QR para un ticket.
 * Devuelve un object URL (blob:) que puede usarse directamente en <img src>.
 * Recuerda revocar el URL con URL.revokeObjectURL() al desmontar.
 */
export async function getTicketQrImage(ticketId: string): Promise<string> {
  const res = await authedFetch(`/api/v1/tickets/${ticketId}/qr`)
  if (!res.ok) {
    throw await apiError(res, "No se pudo cargar el código QR")
  }
  const blob = await res.blob()
  return URL.createObjectURL(blob)
}

/**
 * Escanea una entrada en puerta (promotor autenticado). 409 significa que la
 * entrada ya se usó, está cancelada o no se ha pagado (`code` dice cuál): es un caso normal, no un
 * error grave. 404 es que no existe o es de otra promotora; 400, que el código no es de una entrada.
 */
export async function scanTicket(ticketId: string): Promise<void> {
  await request(`/api/v1/tickets/${ticketId}/scan`, "Error al escanear la entrada", "POST")
}

export async function getEventAccessStats(eventId: string): Promise<EventAccessStats> {
  return request<EventAccessStats>(`/api/v1/events/${eventId}/access-stats`, "Error al cargar el acceso en puerta")
}
