import { authedFetch, apiError } from "./client"

// ── Tipos ────────────────────────────────────────────────────────────────────

export type PassportLevel = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM"
export type PassportBadgeCode = "FIRST_CONCERT" | "LOCAL_GUARDIAN" | "NOMAD" | "EARLY_DISCOVERER"

export interface PassportStamp {
  id: string
  eventId: string | null
  eventTitle: string
  venueName: string
  venueCity: string
  eventDate: string
  posterUrl: string | null
}

export interface PassportBadge {
  type: PassportBadgeCode
  earnedAt: string
  /** Por qué la ha ganado. */
  criteria: string
}

export interface PassportResponse {
  currentLevel: PassportLevel
  stamps: PassportStamp[]
  /** Solo las ganadas. */
  badges: PassportBadge[]
}

// ── Fan: consultar mi pasaporte ───────────────────────────────────────────────

export async function getMyPassport(): Promise<PassportResponse> {
  const res = await authedFetch("/api/v1/users/me/passport")
  if (!res.ok) {
    throw await apiError(res, "Error al cargar el pasaporte")
  }
  return res.json()
}

// ── Fan: canjear early access de un evento ────────────────────────────────────

export async function redeemEarlyAccess(eventId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/events/${eventId}/early-access/redeem`, {
    method: "POST",
  })
  if (!res.ok) {
    throw await apiError(res, "Error al canjear el acceso anticipado")
  }
}

// ── Admin: revocación manual de un sello ──────────────────────────────────────

export interface RevokeStampPayload {
  reasonCode: string
  detail?: string
}

export async function revokeStamp(stampId: string, payload: RevokeStampPayload): Promise<void> {
  const res = await authedFetch(`/api/v1/passport/stamps/${stampId}/revoke`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al revocar el sello")
  }
}
