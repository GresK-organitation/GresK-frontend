import { apiError, publicFetch, authedFetch, request } from "./client"
import { allPages } from "./page"
import type {
  Blueprint,
  BlueprintInput,
  Branding,
  ClauseTemplate,
  ContractAuditEvent,
  ContractParty,
  ContractResponse,
  ContractStatus,
  ContractSummaryResponse,
  ContractType,
  ContractVersion,
  Counterparty,
  CreateContractRequest,
  PublicContractResponse,
  SaveClauseTemplateRequest,
  UpdateContractRequest,
} from "./types/contract"
import type { PageResponse } from "./types/page"

/** Todos los contratos que cumplen los filtros, el último actualizado primero. */
export async function getContracts(status?: ContractStatus, type?: ContractType): Promise<ContractSummaryResponse[]> {
  return allPages(async (page, size) => {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (status) params.set("status", status)
    if (type) params.set("type", type)
    return request<PageResponse<ContractSummaryResponse>>(`/api/v1/contracts?${params}`, "Error al cargar contratos")
  })
}

export async function getContract(id: string): Promise<ContractResponse> {
  return request<ContractResponse>(`/api/v1/contracts/${id}`, "Contrato no encontrado")
}

export async function createContract(payload: CreateContractRequest): Promise<ContractResponse> {
  return request<ContractResponse>("/api/v1/contracts", "Error al crear el contrato", "POST", payload)
}

export async function updateContract(
  id: string,
  payload: UpdateContractRequest,
): Promise<ContractResponse> {
  return request<ContractResponse>(`/api/v1/contracts/${id}`, "Error al actualizar el contrato", "PUT", payload)
}

export async function sendContract(id: string): Promise<ContractResponse> {
  return request<ContractResponse>(`/api/v1/contracts/${id}/send`, "Error al enviar el contrato", "POST")
}

export async function signContract(id: string): Promise<ContractResponse> {
  return request<ContractResponse>(`/api/v1/contracts/${id}/sign`, "Error al firmar el contrato", "POST")
}

export async function archiveContract(id: string): Promise<ContractResponse> {
  return request<ContractResponse>(`/api/v1/contracts/${id}/archive`, "Error al archivar el contrato", "POST")
}

export async function cancelContract(id: string): Promise<ContractResponse> {
  return request<ContractResponse>(`/api/v1/contracts/${id}/cancel`, "Error al cancelar el contrato", "POST")
}

export async function cloneContract(id: string): Promise<ContractResponse> {
  return request<ContractResponse>(`/api/v1/contracts/${id}/clone`, "Error al clonar el contrato", "POST")
}

export async function downloadContractPdf(id: string, referenceNumber: string): Promise<void> {
  const res = await authedFetch(`/api/v1/contracts/${id}/pdf`)
  if (!res.ok) throw await apiError(res, "Error al descargar PDF")
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `contrato-${referenceNumber}.pdf`
  a.click()
  URL.revokeObjectURL(url)
}

export async function uploadSignedPdf(id: string, file: File): Promise<ContractResponse> {
  const formData = new FormData()
  formData.append("file", file)
  const res = await authedFetch(`/api/v1/contracts/${id}/signed-pdf`, { method: "POST", body: formData })
  if (!res.ok) {
    throw await apiError(res, "Error al subir el PDF firmado")
  }
  return res.json()
}

/** Estados en los que el enlace público enseña el contrato (el backend oculta el resto). */
export function isShareable(status: ContractStatus): boolean {
  return status !== "DRAFT" && status !== "CANCELLED" && status !== "VOIDED"
}

export async function getPublicContract(shareToken: string): Promise<PublicContractResponse> {
  const res = await publicFetch(`/api/v1/contracts/public/${shareToken}`)
  if (!res.ok) {
    throw await apiError(res, "Contrato no disponible")
  }
  return res.json()
}

/** Todo lo que ha pasado con el contrato, lo último primero. */
export const getContractAuditTrail = (contractId: string) =>
  allPages((page, size) => request<PageResponse<ContractAuditEvent>>(`/api/v1/contracts/${contractId}/audit-trail?page=${page}&size=${size}`, "Error al cargar el historial de actividad"))

/** Quita el vínculo del contrato con su evento (válido en cualquier estado). */
export async function unlinkContractEvent(contractId: string): Promise<ContractResponse> {
  return request<ContractResponse>(`/api/v1/contracts/${contractId}/linked-event`, "No se pudo desvincular el evento", "DELETE")
}

/** Vincula un contrato a una producción o lo marca como "general" (válido en cualquier estado). */
export async function linkContract(
  contractId: string,
  target: { showId: string } | { general: true },
): Promise<ContractResponse> {
  return request<ContractResponse>(`/api/v1/contracts/${contractId}/link`, "No se pudo vincular el contrato", "PUT", target)
}

// ── Ayudas para rellenar y volver a borrador ──────────────────────────────────
export const getCompanyProfile = () =>
  request<ContractParty | null>("/api/v1/contracts/company-profile", "Error al cargar los datos de empresa")

export const saveCompanyProfile = (profile: ContractParty) =>
  request<ContractParty>("/api/v1/contracts/company-profile", "Error al guardar los datos de empresa", "PUT", profile)

/** Con quién se han hecho contratos, la última usada primero. */
export const getCounterparties = () =>
  allPages((page, size) => request<PageResponse<Counterparty>>(`/api/v1/contracts/counterparties?page=${page}&size=${size}`, "Error al cargar las contrapartes"))

/** Devuelve a borrador un contrato enviado (guarda antes una versión). */
export const reopenContract = (id: string) =>
  request<ContractResponse>(`/api/v1/contracts/${id}/reopen`, "No se pudo volver a borrador", "POST")

export const getBranding = () => request<Branding>("/api/v1/contracts/branding", "Error al cargar tu marca")

export const saveBranding = (payload: { accentColor: string; footerText: string | null; removeLogo?: boolean }) =>
  request<Branding>("/api/v1/contracts/branding", "Error al guardar tu marca", "PUT", payload)

export async function uploadBrandingLogo(file: File): Promise<Branding> {
  const body = new FormData()
  body.append("file", file)
  const res = await authedFetch("/api/v1/contracts/branding/logo", { method: "POST", body })
  if (!res.ok) {
    throw await apiError(res, "No se pudo subir el logo")
  }
  return res.json()
}

export const getLogo = async (logoId: string) =>
  (await request<{ dataUrl: string }>(`/api/v1/contracts/logos/${logoId}`, "No se pudo cargar el logo")).dataUrl

// ── Versiones ───────────────────────────────────────────────────────────────

export async function createContractVersion(
  contractId: string,
  changeSummary?: string,
): Promise<ContractVersion> {
  return request<ContractVersion>(`/api/v1/contracts/${contractId}/versions`, "Error al crear la versión", "POST", changeSummary ? { changeSummary } : {})
}

/** Las versiones guardadas, la última primero. */
export async function getContractVersions(contractId: string): Promise<ContractVersion[]> {
  return allPages(async (page, size) => {
    return request<PageResponse<ContractVersion>>(`/api/v1/contracts/${contractId}/versions?page=${page}&size=${size}`, "Error al cargar el historial de versiones")
  })
}

// ── Plantillas de documento ─────────────────────────────────────────────────
const BASE = "/api/v1/contract-blueprints"

/** Las de GresK primero y, después, las propias por nombre. */
export const getBlueprints = () =>
  allPages((page, size) => request<PageResponse<Blueprint>>(`${BASE}?page=${page}&size=${size}`, "Error al cargar las plantillas"))

export const getBlueprint = (id: string) => request<Blueprint>(`${BASE}/${id}`, "Plantilla no encontrada")

export const createBlueprint = (input: BlueprintInput) => request<Blueprint>(BASE, "No se pudo crear la plantilla", "POST", input)

export const updateBlueprint = (id: string, input: BlueprintInput) => request<Blueprint>(`${BASE}/${id}`, "No se pudo guardar la plantilla", "PUT", input)

export const deleteBlueprint = (id: string) => request<void>(`${BASE}/${id}`, "No se pudo borrar la plantilla", "DELETE")

// ── Plantillas de cláusulas ─────────────────────────────────────────────────

/** Con un tipo, las que valen para él: primero las de GresK y después las propias. Sin tipo, solo las propias. */
export async function getClauseTemplates(type?: ContractType): Promise<ClauseTemplate[]> {
  return allPages(async (page, size) => {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (type) params.set("type", type)
    return request<PageResponse<ClauseTemplate>>(`/api/v1/clause-templates?${params}`, "Error al cargar las cláusulas")
  })
}

export async function createClauseTemplate(payload: SaveClauseTemplateRequest): Promise<ClauseTemplate> {
  return request<ClauseTemplate>("/api/v1/clause-templates", "Error al crear la cláusula", "POST", payload)
}

export async function updateClauseTemplate(
  id: string,
  payload: SaveClauseTemplateRequest,
): Promise<ClauseTemplate> {
  return request<ClauseTemplate>(`/api/v1/clause-templates/${id}`, "Error al actualizar la cláusula", "PUT", payload)
}

export async function deleteClauseTemplate(id: string): Promise<void> {
  await request(`/api/v1/clause-templates/${id}`, "Error al eliminar la cláusula", "DELETE")
}
