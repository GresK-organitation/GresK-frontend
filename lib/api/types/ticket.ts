export interface TicketResponse {
  id: string
  eventId: string
  status: "PENDING_PAYMENT" | "PURCHASED" | "USED" | "CANCELLED"
  /** `null` mientras no se paga. */
  qrCode: string | null
  purchasedAt: string  // ISO-8601
  /** El concierto se ha cancelado y falta devolver el importe. */
  refundPending: boolean
}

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
