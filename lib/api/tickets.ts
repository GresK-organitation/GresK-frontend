import { authedFetch, apiError } from "./client"
import { allPages, type PageResponse } from "./page"

export interface TicketResponse {
  id: string
  eventId: string
  status: "PENDING_PAYMENT" | "PURCHASED" | "USED" | "CANCELLED"
  /** `null` mientras no se paga. */
  qrCode: string | null
  purchasedAt: string  // ISO-8601
}

/** Lista todas las entradas del usuario autenticado, también las pendientes de pago y las canceladas. */
export async function getUserTickets(): Promise<TicketResponse[]> {
  return allPages<TicketResponse>(async (page, size) => {
    const res = await authedFetch(`/api/v1/users/me/tickets?page=${page}&size=${size}`)
    if (!res.ok) {
      throw await apiError(res, "Error al cargar las entradas")
    }
    return res.json() as Promise<PageResponse<TicketResponse>>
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
  const res = await authedFetch(`/api/v1/tickets/${ticketId}/scan`, { method: "POST" })
  if (!res.ok) {
    throw await apiError(res, "Error al escanear la entrada")
  }
}

// ── Acceso en puerta (promotora) ─────────────────────────────────────────────

export interface AccessSlot {
  from: string    // ISO-8601, inicio de la franja de 15 min
  count: number
}

export interface AccessScan {
  ticketId: string
  at: string      // ISO-8601
}

export interface EventAccessStats {
  eventId: string
  capacity: number
  /** Entradas no canceladas. */
  sold: number
  /** Entradas ya escaneadas en puerta. */
  scanned: number
  now: string
  /** Últimas 12 franjas de 15 min (3 h), de más antigua a más reciente. */
  slots: AccessSlot[]
  /** Últimos escaneos, el más reciente primero. */
  recent: AccessScan[]
}

export async function getEventAccessStats(eventId: string): Promise<EventAccessStats> {
  const res = await authedFetch(`/api/v1/events/${eventId}/access-stats`)
  if (!res.ok) {
    throw await apiError(res, "Error al cargar el acceso en puerta")
  }
  return res.json()
}
