import { authedFetch, apiError } from "./client"
import { allPages, type PageResponse } from "./page"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type DocumentType = "NATIONAL_ID" | "PASSPORT" | "WORK_VISA" | "RESIDENCE_PERMIT"

// ── Response shapes ───────────────────────────────────────────────────────────

export interface BandMemberDocument {
  documentType: DocumentType
  documentNumber: string
  issuingCountry: string
  /** null si no caduca. */
  expiryDate: string | null
}

export interface BandMemberResponse {
  id: string
  artistId: string
  name: string
  /** null si no se ha indicado. */
  roleInBand: string | null
  active: boolean
  documents: BandMemberDocument[]
}

export interface DocumentExpiryAlertResponse {
  id: string
  artistId: string
  artistName: string
  bandMemberId: string
  bandMemberName: string
  documentType: DocumentType
  expiryDate: string
  message: string
  read: boolean
  createdAt: string
}

// ── Request shapes ────────────────────────────────────────────────────────────

export interface AddBandMemberPayload {
  name: string
  roleInBand?: string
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
    throw await apiError(res, "Error al añadir el miembro de banda")
  }
  return res.json()
}

export async function getBandMembers(artistId: string): Promise<BandMemberResponse[]> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/band-members`)
  if (!res.ok) {
    throw await apiError(res, "Error al cargar los miembros de banda")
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
    throw await apiError(res, "Error al actualizar el documento")
  }
  return res.json()
}

// ── Alertas de caducidad (promotora, no por artista) ─────────────────────────

/** Todas, leídas incluidas: primero las que están sin leer. */
export function getDocumentExpiryAlerts(): Promise<DocumentExpiryAlertResponse[]> {
  return allPages<DocumentExpiryAlertResponse>(async (page, size) => {
    const res = await authedFetch(`/api/v1/promoter/document-expiry-alerts?page=${page}&size=${size}`)
    if (!res.ok) {
      throw await apiError(res, "Error al cargar las alertas de documentación")
    }
    return res.json() as Promise<PageResponse<DocumentExpiryAlertResponse>>
  })
}

export async function markDocumentExpiryAlertRead(
  alertId: string,
): Promise<DocumentExpiryAlertResponse> {
  const res = await authedFetch(`/api/v1/promoter/document-expiry-alerts/${alertId}/read`, {
    method: "PATCH",
  })
  if (!res.ok) {
    throw await apiError(res, "Error al marcar la alerta como leída")
  }
  return res.json()
}
