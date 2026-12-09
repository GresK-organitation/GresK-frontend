import { authedFetch, ApiException } from "./client"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type DocumentType = "NATIONAL_ID" | "PASSPORT" | "WORK_VISA" | "RESIDENCE_PERMIT"

// ── Response shapes ───────────────────────────────────────────────────────────

export interface BandMemberDocument {
  documentType: DocumentType
  documentNumber: string
  issuingCountry: string
  expiryDate: string
}

/** Respuesta no documentada explícitamente en el ticket — inferida a partir del request body. */
export interface BandMemberResponse {
  id: string
  artistId: string
  name: string
  role: string | null
  documents: BandMemberDocument[]
  createdAt: string
  updatedAt: string
}

/** Respuesta no documentada en el ticket — modelada sobre RiderAlertResponse (lib/api/riders.ts). */
export interface DocumentExpiryAlertResponse {
  id: string
  artistId: string
  artistName: string | null
  bandMemberId: string
  bandMemberName: string | null
  documentType: DocumentType
  expiryDate: string
  read: boolean
  createdAt: string
}

// ── Request shapes ────────────────────────────────────────────────────────────

/** Body no documentado en el ticket para POST band-members — inferido: nombre (+ rol opcional). */
export interface AddBandMemberPayload {
  name: string
  role?: string
}

export interface UpdateBandMemberDocumentPayload {
  documentType: DocumentType
  documentNumber: string
  issuingCountry: string
  expiryDate: string
}

// ── Band members ──────────────────────────────────────────────────────────────

export async function addBandMember(
  artistId: string,
  payload: AddBandMemberPayload,
): Promise<BandMemberResponse> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/band-members`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al añadir el miembro de banda")
  }
  return res.json()
}

export async function getBandMembers(artistId: string): Promise<BandMemberResponse[]> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/band-members`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar los miembros de banda")
  }
  return res.json()
}

export async function updateBandMemberDocument(
  artistId: string,
  bandMemberId: string,
  payload: UpdateBandMemberDocumentPayload,
): Promise<BandMemberResponse> {
  const res = await authedFetch(
    `/api/v1/artists/${artistId}/band-members/${bandMemberId}/documents`,
    { method: "PUT", body: JSON.stringify(payload) },
  )
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al actualizar el documento")
  }
  return res.json()
}

// ── Alertas de caducidad (promotora, no por artista) ─────────────────────────

export async function getDocumentExpiryAlerts(): Promise<DocumentExpiryAlertResponse[]> {
  const res = await authedFetch("/api/v1/promoter/document-expiry-alerts")
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar las alertas de documentación")
  }
  return res.json()
}

export async function markDocumentExpiryAlertRead(
  alertId: string,
): Promise<DocumentExpiryAlertResponse> {
  const res = await authedFetch(`/api/v1/promoter/document-expiry-alerts/${alertId}/read`, {
    method: "PATCH",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al marcar la alerta como leída")
  }
  return res.json()
}
