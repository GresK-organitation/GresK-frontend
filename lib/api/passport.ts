import { authedFetch, ApiException } from "./client"

// ── Tipos ────────────────────────────────────────────────────────────────────

export type PassportLevel = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM"
export type PassportBadgeCode = "FIRST_CONCERT" | "LOCAL_GUARDIAN" | "NOMAD"

export interface PassportStamp {
  id: string
  eventId: string | null
  eventTitle: string
  venueName: string
  venueCity: string
  eventDate: string
  posterAssetId: string | null
}

export interface PassportBadge {
  code: PassportBadgeCode
  achieved: boolean
  criteria: string
}

export interface PassportResponse {
  currentLevel: PassportLevel
  stamps: PassportStamp[]
  badges: PassportBadge[]
}

// ── Fan: consultar mi pasaporte ───────────────────────────────────────────────

export async function getMyPassport(): Promise<PassportResponse> {
  const res = await authedFetch("/api/v1/users/me/passport")
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar el pasaporte")
  }
  return res.json()
}

// ── Fan: canjear early access de un evento ────────────────────────────────────

export async function redeemEarlyAccess(eventId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/events/${eventId}/early-access/redeem`, {
    method: "POST",
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al canjear el acceso anticipado")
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
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al revocar el sello")
  }
}
