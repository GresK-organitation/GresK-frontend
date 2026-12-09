import { authedFetch, ApiException, API_BASE_URL } from "./client"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type EpkAssetType = "DOSSIER" | "LOGO_VECTOR" | "PRESS_PHOTO" | "RIDER"

// ── Response shapes ───────────────────────────────────────────────────────────

export interface EpkAssetVersion {
  versionNumber: number
  downloadUrl: string
  fileName: string
  mimeType: string
  fileSizeBytes: number
  uploadedByUserId: string
  uploadedAt: string
}

export interface EpkAssetResponse {
  id: string
  artistId: string
  promoterId: string
  type: EpkAssetType
  label: string
  archived: boolean
  versions: EpkAssetVersion[]
  createdAt: string
  updatedAt: string
}

export interface EpkShareLinkResponse {
  id: string
  epkAssetId: string
  versionNumber: number
  token: string
  publicUrl: string
  expiresAt: string
  maxDownloads: number | null
  downloadCount: number
  revoked: boolean
  createdAt: string
}

// ── Request shapes ────────────────────────────────────────────────────────────

export interface UploadEpkAssetMeta {
  type: EpkAssetType
  label: string
}

export interface GenerateEpkShareLinkPayload {
  versionNumber?: number
  expiresInHours: number
  maxDownloads?: number
}

// ── API functions ─────────────────────────────────────────────────────────────

export async function uploadEpkAsset(
  artistId: string,
  meta: UploadEpkAssetMeta,
  file: File,
): Promise<EpkAssetResponse> {
  const formData = new FormData()
  formData.append("data", new Blob([JSON.stringify(meta)], { type: "application/json" }))
  formData.append("file", file)
  const res = await authedFetch(`/api/v1/artists/${artistId}/epk`, {
    method: "POST",
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al subir el archivo")
  }
  return res.json()
}

export async function addEpkAssetVersion(
  artistId: string,
  epkAssetId: string,
  file: File,
): Promise<EpkAssetResponse> {
  const formData = new FormData()
  formData.append("file", file)
  const res = await authedFetch(`/api/v1/artists/${artistId}/epk/${epkAssetId}/versions`, {
    method: "POST",
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al añadir la nueva versión")
  }
  return res.json()
}

export async function getEpkAssets(artistId: string): Promise<EpkAssetResponse[]> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/epk`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar el EPK")
  }
  return res.json()
}

export async function archiveEpkAsset(artistId: string, epkAssetId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/epk/${epkAssetId}/archive`, {
    method: "POST",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al archivar el archivo")
  }
}

export async function generateEpkShareLink(
  artistId: string,
  epkAssetId: string,
  payload: GenerateEpkShareLinkPayload,
): Promise<EpkShareLinkResponse> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/epk/${epkAssetId}/share-link`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al generar el enlace de compartición")
  }
  return res.json()
}

export async function revokeEpkShareLink(artistId: string, shareLinkId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/epk/share-link/${shareLinkId}/revoke`, {
    method: "POST",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al revocar el enlace")
  }
}

/** publicUrl viene relativo al backend (p.ej. "/api/v1/public/epk/token") — no al origen del frontend. */
export function getEpkPublicDownloadUrl(publicUrl: string): string {
  return `${API_BASE_URL}${publicUrl}`
}
