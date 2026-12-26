/** Qué significa cada estado de una entrada para quien la compró. */

interface TicketState {
  status: string
  qrCode: string | null
  refundPending?: boolean
}

/** Pagada y no anulada, usada o no: la única que sirve para entrar y cuenta como "voy". */
export const isSold = (ticket: Pick<TicketState, "status">) => ticket.status === "PURCHASED" || ticket.status === "USED"

/**
 * Lo que no vale para entrar pero hay que enseñar en Mis entradas. `null` = nada que contar:
 * la entrada vale, o es un intento de compra que no se llegó a pagar.
 */
export function ticketNotice(ticket: TicketState): string | null {
  if (ticket.status === "PENDING_PAYMENT") return "Pago en curso"
  if (ticket.status === "CANCELLED" && ticket.qrCode) return ticket.refundPending ? "Cancelada · te devolveremos el importe" : "Cancelada"
  return null
}

export type ScanRejection = "already-used" | "cancelled" | "pending" | "doors-closed" | "not-found" | "error"

/** Motivo por el que no se deja pasar una entrada, según el error del servidor al escanearla. */
export function scanRejection(status: number, code?: string): ScanRejection {
  if (status === 404 || status === 400) return "not-found"
  if (code === "TICKET_ALREADY_USED") return "already-used"
  if (code === "TICKET_CANCELLED") return "cancelled"
  if (code === "TICKET_PENDING_PAYMENT") return "pending"
  if (code === "EVENT_DOORS_CLOSED") return "doors-closed"
  return "error"
}
