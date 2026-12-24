import { authedFetch, API_BASE_URL, apiError } from "./client"
import { allPages, type PageResponse } from "./page"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type ContractStatus = "DRAFT" | "SENT" | "DELIVERED" | "SIGNED" | "ARCHIVED" | "CANCELLED" | "VOIDED"
export type ContractType   = "PERFORMANCE" | "REPRESENTATION" | "TICKETING" | "PRIVATE_FESTIVAL"
export type WithholdingTaxType = "NONE" | "IRNR_NON_RESIDENT" | "IRPF_DOMESTIC" | "EU_REVERSE_CHARGE"

// ── Value objects ─────────────────────────────────────────────────────────────

export interface ContractParty {
  name: string | null
  taxId: string | null
  address: string | null
  signatoryName: string | null
  signatoryRole: string | null
  email: string | null
  country: string | null
  taxResident: boolean | null
}

export interface WithholdingTax {
  type: WithholdingTaxType
  ratePercentage: number | null
  taxBase: number | null
  withheldAmount: number | null
  exemptionReason: string | null
}

export interface PerformanceDetails {
  venue: string | null
  eventDate: string | null
  durationMinutes: number | null
  showTime: string | null
}

export interface PaymentTerm {
  percentage: number
  description: string
  method: string
  paid: boolean
}

export interface ContractClause {
  order: number
  title: string
  content: string
}

// ── Response shapes ───────────────────────────────────────────────────────────

export interface ContractResponse {
  layout: ContractLayout | null
  id: string
  referenceNumber: string
  type: ContractType
  status: ContractStatus
  partyA: ContractParty | null
  partyB: ContractParty | null
  performanceDetails: PerformanceDetails | null
  feeAmount: number | null
  feeCurrency: string | null
  paymentTerms: PaymentTerm[]
  clauses: ContractClause[]
  jurisdiction: string | null
  contractCity: string | null
  contractDate: string | null
  linkedEventId: string | null
  linkedShowId: string | null
  linkStatus: "UNASSIGNED" | "LINKED" | "GENERAL"
  linkedArtistId: string | null
  linkedRiderId: string | null
  hasSignedPdf: boolean
  shareToken: string | null
  withholdingTax: WithholdingTax | null
  currentVersionNumber: number
  createdAt: string
  updatedAt: string
}

export interface ContractSummaryResponse {
  id: string
  referenceNumber: string
  type: ContractType
  status: ContractStatus
  partyBName: string | null
  feeAmount: number | null
  feeCurrency: string | null
  contractDate: string | null
  updatedAt: string
  linkedShowId: string | null
  linkStatus: "UNASSIGNED" | "LINKED" | "GENERAL"
  linkedArtistId: string | null
  perfEventDate: string | null
}

// ── Request shapes ────────────────────────────────────────────────────────────

export interface CreateContractRequest {
  type: ContractType
  partyAName?: string | null
  partyATaxId?: string | null
  partyAAddress?: string | null
  partyASignatoryName?: string | null
  partyASignatoryRole?: string | null
  partyAEmail?: string | null
  partyACountry?: string | null
  partyATaxResident?: boolean | null
}

export interface ContractLayout {
  title: string | null
  intro: string | null
  footer: string | null
  logoId: string | null
  logoPosition: "LEFT" | "CENTER" | "RIGHT" | "NONE"
  logoSize: "SMALL" | "MEDIUM" | "LARGE"
  accentColor: string
  pageNumbers: boolean
}

export interface UpdateContractRequest {
  layout?: ContractLayout | null
  partyA?: Partial<ContractParty> | null
  partyB?: Partial<ContractParty> | null
  perfVenue?: string | null
  perfEventDate?: string | null
  perfDurationMinutes?: number | null
  perfShowTime?: string | null
  feeAmount?: number | null
  feeCurrency?: string | null
  paymentTerms?: PaymentTerm[] | null
  clauses?: ContractClause[] | null
  jurisdiction?: string | null
  contractCity?: string | null
  contractDate?: string | null
  linkedEventId?: string | null
  linkedArtistId?: string | null
  linkedRiderId?: string | null
  withholdingTax?: WithholdingTax | null
}

// ── API functions ─────────────────────────────────────────────────────────────

/** Todos los contratos que cumplen los filtros, el último actualizado primero. */
export async function getContracts(status?: ContractStatus, type?: ContractType): Promise<ContractSummaryResponse[]> {
  return allPages(async (page, size) => {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (status) params.set("status", status)
    if (type) params.set("type", type)
    return request<PageResponse<ContractSummaryResponse>>(`/api/v1/contracts?${params}`, "GET", "Error al cargar contratos")
  })
}

export async function getContract(id: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${id}`)
  if (!res.ok) {
    throw await apiError(res, "Contrato no encontrado")
  }
  return res.json()
}

export async function createContract(payload: CreateContractRequest): Promise<ContractResponse> {
  const res = await authedFetch("/api/v1/contracts", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al crear el contrato")
  }
  return res.json()
}

export async function updateContract(
  id: string,
  payload: UpdateContractRequest,
): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al actualizar el contrato")
  }
  return res.json()
}

export async function sendContract(id: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${id}/send`, { method: "POST" })
  if (!res.ok) {
    throw await apiError(res, "Error al enviar el contrato")
  }
  return res.json()
}

export async function signContract(id: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${id}/sign`, { method: "POST" })
  if (!res.ok) {
    throw await apiError(res, "Error al firmar el contrato")
  }
  return res.json()
}

export async function archiveContract(id: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${id}/archive`, { method: "POST" })
  if (!res.ok) {
    throw await apiError(res, "Error al archivar el contrato")
  }
  return res.json()
}

export async function cancelContract(id: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${id}/cancel`, { method: "POST" })
  if (!res.ok) {
    throw await apiError(res, "Error al cancelar el contrato")
  }
  return res.json()
}

export async function cloneContract(id: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${id}/clone`, { method: "POST" })
  if (!res.ok) {
    throw await apiError(res, "Error al clonar el contrato")
  }
  return res.json()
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

export type PublicContractResponse = Pick<
  ContractResponse,
  | "referenceNumber" | "type" | "status" | "partyA" | "partyB" | "performanceDetails"
  | "feeAmount" | "feeCurrency" | "paymentTerms" | "clauses" | "jurisdiction" | "contractCity" | "contractDate"
> & {
  /** Cómo se ve; el logo llega incrustado. */
  look: {
    title: string | null
    intro: string | null
    footer: string | null
    logoDataUrl: string | null
    logoPosition: ContractLayout["logoPosition"]
    logoSize: ContractLayout["logoSize"]
    accentColor: string
  }
}

export async function getPublicContract(shareToken: string): Promise<PublicContractResponse> {
  const res = await fetch(`${API_BASE_URL}/api/v1/contracts/public/${shareToken}`)
  if (!res.ok) {
    throw await apiError(res, "Contrato no disponible")
  }
  return res.json()
}

// ── Audit trail ───────────────────────────────────────────────────────────────

export interface ContractAuditEvent {
  id: string
  action: string
  actor: string
  occurredAt: string
  metadata: Record<string, unknown>
}

/** Todo lo que ha pasado con el contrato, lo último primero. */
export const getContractAuditTrail = (contractId: string) =>
  allPages((page, size) => request<PageResponse<ContractAuditEvent>>(
    `/api/v1/contracts/${contractId}/audit-trail?page=${page}&size=${size}`, "GET", "Error al cargar el historial de actividad"))

/** Quita el vínculo del contrato con su evento (válido en cualquier estado). */
export async function unlinkContractEvent(contractId: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${contractId}/linked-event`, { method: "DELETE" })
  if (!res.ok) {
    throw await apiError(res, "No se pudo desvincular el evento")
  }
  return res.json()
}

/** Vincula un contrato a una producción o lo marca como "general" (válido en cualquier estado). */
export async function linkContract(
  contractId: string,
  target: { showId: string } | { general: true },
): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${contractId}/link`, {
    method: "PUT",
    body: JSON.stringify(target),
  })
  if (!res.ok) {
    throw await apiError(res, "No se pudo vincular el contrato")
  }
  return res.json()
}

// ── Ayudas para rellenar y volver a borrador ──────────────────────────────────

async function request<T>(path: string, method: string, failure: string, body?: unknown): Promise<T> {
  const res = await authedFetch(path, { method, ...(body !== undefined && { body: JSON.stringify(body) }) })
  if (!res.ok) {
    throw await apiError(res, failure)
  }
  return (res.status === 204 ? null : res.json()) as T
}

export const getCompanyProfile = () =>
  request<ContractParty | null>("/api/v1/contracts/company-profile", "GET", "Error al cargar los datos de empresa")

export const saveCompanyProfile = (profile: ContractParty) =>
  request<ContractParty>("/api/v1/contracts/company-profile", "PUT", "Error al guardar los datos de empresa", profile)

export interface Counterparty { artistId: string | null; party: ContractParty }

/** Con quién se han hecho contratos, la última usada primero. */
export const getCounterparties = () =>
  allPages((page, size) => request<PageResponse<Counterparty>>(
    `/api/v1/contracts/counterparties?page=${page}&size=${size}`, "GET", "Error al cargar las contrapartes"))

/** Devuelve a borrador un contrato enviado (guarda antes una versión). */
export const reopenContract = (id: string) =>
  request<ContractResponse>(`/api/v1/contracts/${id}/reopen`, "POST", "No se pudo volver a borrador")

// ── Marca de la promotora ─────────────────────────────────────────────────────

export interface Branding {
  logoId: string | null
  accentColor: string
  footerText: string | null
  logoDataUrl: string | null
}

export const getBranding = () => request<Branding>("/api/v1/contracts/branding", "GET", "Error al cargar tu marca")

export const saveBranding = (payload: { accentColor: string; footerText: string | null; removeLogo?: boolean }) =>
  request<Branding>("/api/v1/contracts/branding", "PUT", "Error al guardar tu marca", payload)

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
  (await request<{ dataUrl: string }>(`/api/v1/contracts/logos/${logoId}`, "GET", "No se pudo cargar el logo")).dataUrl
