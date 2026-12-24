import { request } from "./client"
import type { PassportResponse, RevokeStampPayload } from "./types/passport"

// ── Fan: consultar mi pasaporte ───────────────────────────────────────────────

export async function getMyPassport(): Promise<PassportResponse> {
  return request<PassportResponse>("/api/v1/users/me/passport", "Error al cargar el pasaporte")
}

// ── Fan: canjear early access de un evento ────────────────────────────────────

export async function redeemEarlyAccess(eventId: string): Promise<void> {
  await request(`/api/v1/events/${eventId}/early-access/redeem`, "Error al canjear el acceso anticipado", "POST")
}

export async function revokeStamp(stampId: string, payload: RevokeStampPayload): Promise<void> {
  await request(`/api/v1/passport/stamps/${stampId}/revoke`, "Error al revocar el sello", "POST", payload)
}
