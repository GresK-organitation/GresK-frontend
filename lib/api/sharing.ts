/** Enlaces públicos, envío por Gmail y PDF firmado de contratos y riders. */
import { authedFetch, ApiException } from "./client"

export type DocumentKind = "contract" | "rider"

const BASE: Record<DocumentKind, string> = { contract: "/api/v1/contracts", rider: "/api/v1/riders" }

export interface ShareInfo {
  token: string | null
  expiresAt: string | null
  expired: boolean
  viewCount: number
  firstViewedAt: string | null
  lastViewedAt: string | null
}

export interface EmailPayload {
  to: string
  subject: string
  message: string
  attachPdf: boolean
  includeLink: boolean
  expiresInDays: number | null
}

async function request(path: string, method: string, failure: string, body?: unknown): Promise<Response> {
  const res = await authedFetch(path, { method, ...(body !== undefined && { body: JSON.stringify(body) }) })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? failure)
  }
  return res
}

export const publicUrl = (kind: DocumentKind, id: string, token: string) =>
  kind === "contract"
    ? `${window.location.origin}/contracts/public/${token}`
    : `${window.location.origin}/riders/public/${token}?riderId=${id}`

export const getShare = async (kind: DocumentKind, id: string): Promise<ShareInfo> =>
  (await request(`${BASE[kind]}/${id}/share-link`, "GET", "No se pudo consultar el enlace")).json()

/** Crea el enlace o cambia su validez (0 = sin caducidad). */
export const createShare = async (kind: DocumentKind, id: string, expiresInDays: number) => {
  await request(`${BASE[kind]}/${id}/share-link`, "POST", "No se pudo crear el enlace", { expiresInDays })
}

export const revokeShare = async (kind: DocumentKind, id: string) => {
  await request(`${BASE[kind]}/${id}/share-link`, "DELETE", "No se pudo anular el enlace")
}

export const sendByEmail = async (kind: DocumentKind, id: string, payload: EmailPayload) => {
  await request(`${BASE[kind]}/${id}/email`, "POST", "No se pudo enviar el correo", payload)
}

/** Abre la descarga del PDF firmado (enlace temporal del almacenamiento). */
export async function openSignedPdf(contractId: string): Promise<void> {
  const res = await request(`/api/v1/contracts/${contractId}/signed-pdf`, "GET", "No hay PDF firmado")
  const { url } = (await res.json()) as { url: string }
  window.location.assign(url)
}
