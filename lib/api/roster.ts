import { authedFetch, ApiException } from "./client"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type RosterRole =
  | "BOOKING_AGENT"
  | "MANAGEMENT"
  | "TOUR_MANAGER"
  | "PR"
  | "LEGAL"
  | "OTHER"

// ── Response shapes ───────────────────────────────────────────────────────────

/** Respuesta no documentada explícitamente en el ticket — inferida a partir del request body. */
export interface RosterMemberResponse {
  id: string
  artistId: string
  name: string
  role: RosterRole
  phone: string | null
  email: string | null
  billingLegalName: string | null
  billingTaxId: string | null
  billingAddress: string | null
  billingIban: string | null
  primary: boolean
  active: boolean
  createdAt: string
  updatedAt: string
}

// ── Request shapes ────────────────────────────────────────────────────────────

export interface RosterMemberPayload {
  name: string
  role: RosterRole
  phone: string
  email?: string
  billingLegalName?: string
  billingTaxId?: string
  billingAddress?: string
  billingIban?: string
  primary: boolean
}

export interface UpdateRosterMemberPayload extends RosterMemberPayload {
  active: boolean
}

// ── API functions ─────────────────────────────────────────────────────────────

export async function addRosterMember(
  artistId: string,
  payload: RosterMemberPayload,
): Promise<RosterMemberResponse> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/roster`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al añadir el contacto")
  }
  return res.json()
}

export async function getRosterMembers(artistId: string): Promise<RosterMemberResponse[]> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/roster`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar el roster")
  }
  return res.json()
}

export async function updateRosterMember(
  artistId: string,
  rosterMemberId: string,
  payload: UpdateRosterMemberPayload,
): Promise<RosterMemberResponse> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/roster/${rosterMemberId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al actualizar el contacto")
  }
  return res.json()
}

export async function deactivateRosterMember(artistId: string, rosterMemberId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/roster/${rosterMemberId}/deactivate`, {
    method: "POST",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al desactivar el contacto")
  }
}
