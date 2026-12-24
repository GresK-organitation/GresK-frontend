import { request } from "./client"
import type { DocumentKind, EmailPayload, ShareInfo } from "./types/sharing"

const BASE: Record<DocumentKind, string> = { contract: "/api/v1/contracts", rider: "/api/v1/riders" }

export const publicUrl = (kind: DocumentKind, id: string, token: string) =>
  kind === "contract"
    ? `${window.location.origin}/contracts/public/${token}`
    : `${window.location.origin}/riders/public/${token}?riderId=${id}`

export const getShare = (kind: DocumentKind, id: string) =>
  request<ShareInfo>(`${BASE[kind]}/${id}/share-link`, "No se pudo consultar el enlace")

/** Crea el enlace o cambia su validez (0 = sin caducidad). */
export const createShare = (kind: DocumentKind, id: string, expiresInDays: number) =>
  request(`${BASE[kind]}/${id}/share-link`, "No se pudo crear el enlace", "POST", { expiresInDays })

export const revokeShare = (kind: DocumentKind, id: string) =>
  request(`${BASE[kind]}/${id}/share-link`, "No se pudo anular el enlace", "DELETE")

export const sendByEmail = (kind: DocumentKind, id: string, payload: EmailPayload) =>
  request(`${BASE[kind]}/${id}/email`, "No se pudo enviar el correo", "POST", payload)

/** Abre la descarga del PDF firmado (enlace temporal del almacenamiento). */
export async function openSignedPdf(contractId: string): Promise<void> {
  const { url } = await request<{ url: string }>(`/api/v1/contracts/${contractId}/signed-pdf`, "No hay PDF firmado")
  window.location.assign(url)
}
