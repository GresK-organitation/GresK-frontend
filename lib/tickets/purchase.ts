import { ApiError } from "@/lib/api/client"
import { purchaseTicket } from "@/lib/api/event"
import { redeemEarlyAccess } from "@/lib/api/passport"

/**
 * Compra una entrada. Si el concierto está en venta anticipada, canjea antes el acceso con el pasaporte; si el nivel
 * no llega o el cupo se ha agotado, lanza ese motivo.
 */
export async function buyTicket(eventId: string, recommendationId?: string) {
  try {
    return await purchaseTicket(eventId, recommendationId)
  } catch (e) {
    if (!(e instanceof ApiError) || e.code !== "EARLY_ACCESS_REQUIRED") throw e
    await redeemEarlyAccess(eventId)
    return purchaseTicket(eventId, recommendationId)
  }
}
