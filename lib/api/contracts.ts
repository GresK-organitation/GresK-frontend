import { authedFetch, ApiException, API_BASE_URL } from "./client"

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
  signedPdfAssetId: string | null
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

export interface ContractStatsResponse {
  draftCount: number
  sentCount: number
  deliveredCount: number
  signedCount: number
  archivedCount: number
  cancelledCount: number
  voidedCount: number
  totalSignedFeeValue: number
  countByType: Record<ContractType, number>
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

export interface CreateContractFromTemplateRequest extends CreateContractRequest {
  linkedEventId?: string | null
  linkedArtistId?: string | null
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

export async function getContracts(
  status?: ContractStatus,
  type?: ContractType,
): Promise<ContractSummaryResponse[]> {
  const params = new URLSearchParams()
  if (status) params.set("status", status)
  if (type)   params.set("type", type)
  const qs = params.toString() ? `?${params.toString()}` : ""
  const res = await authedFetch(`/api/v1/contracts${qs}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar contratos")
  }
  return res.json()
}

export async function getContractStats(): Promise<ContractStatsResponse> {
  const res = await authedFetch("/api/v1/contracts/stats")
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar estadísticas")
  }
  return res.json()
}

export async function getContract(id: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${id}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Contrato no encontrado")
  }
  return res.json()
}

export async function createContract(payload: CreateContractRequest): Promise<ContractResponse> {
  const res = await authedFetch("/api/v1/contracts", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al crear el contrato")
  }
  return res.json()
}

export async function createContractFromTemplate(
  payload: CreateContractFromTemplateRequest,
): Promise<ContractResponse> {
  const res = await authedFetch("/api/v1/contracts/from-template", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al crear el contrato desde plantilla")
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
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al actualizar el contrato")
  }
  return res.json()
}

export async function sendContract(id: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${id}/send`, { method: "POST" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al enviar el contrato")
  }
  return res.json()
}

export async function signContract(id: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${id}/sign`, { method: "POST" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al firmar el contrato")
  }
  return res.json()
}

export async function archiveContract(id: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${id}/archive`, { method: "POST" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al archivar el contrato")
  }
  return res.json()
}

export async function cancelContract(id: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${id}/cancel`, { method: "POST" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cancelar el contrato")
  }
  return res.json()
}

export async function cloneContract(id: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${id}/clone`, { method: "POST" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al clonar el contrato")
  }
  return res.json()
}

export async function downloadContractPdf(id: string, referenceNumber: string): Promise<void> {
  const token = localStorage.getItem("gresk_token")
  const res = await fetch(`${API_BASE_URL}/api/v1/contracts/${id}/pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) throw new ApiException(res.status, "Error al descargar PDF")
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
  const token = localStorage.getItem("gresk_token")
  const headers = new Headers()
  if (token) headers.set("Authorization", `Bearer ${token}`)
  const res = await fetch(`${API_BASE_URL}/api/v1/contracts/${id}/signed-pdf`, {
    method: "POST",
    headers,
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al subir el PDF firmado")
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
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Contrato no disponible")
  }
  return res.json()
}

// ── Audit trail ───────────────────────────────────────────────────────────────

export interface ContractAuditEvent {
  action: string
  actor: string
  occurredAt: string
  ipAddress?: string
  metadata?: Record<string, unknown>
}

export async function getContractAuditTrail(contractId: string): Promise<ContractAuditEvent[]> {
  const res = await authedFetch(`/api/v1/contracts/${contractId}/audit-trail`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar el historial de actividad")
  }
  return res.json()
}

/** Quita el vínculo del contrato con su evento (válido en cualquier estado). */
export async function unlinkContractEvent(contractId: string): Promise<ContractResponse> {
  const res = await authedFetch(`/api/v1/contracts/${contractId}/linked-event`, { method: "DELETE" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "No se pudo desvincular el evento")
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
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "No se pudo vincular el contrato")
  }
  return res.json()
}

// ── Ayudas para rellenar y volver a borrador ──────────────────────────────────

async function request<T>(path: string, method: string, failure: string, body?: unknown): Promise<T> {
  const res = await authedFetch(path, { method, ...(body !== undefined && { body: JSON.stringify(body) }) })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? failure)
  }
  return (res.status === 204 ? null : res.json()) as T
}

export const getCompanyProfile = () =>
  request<ContractParty | null>("/api/v1/contracts/company-profile", "GET", "Error al cargar los datos de empresa")

export const saveCompanyProfile = (profile: ContractParty) =>
  request<ContractParty>("/api/v1/contracts/company-profile", "PUT", "Error al guardar los datos de empresa", profile)

export interface Counterparty { artistId: string | null; party: ContractParty }

export const getCounterparties = () =>
  request<Counterparty[]>("/api/v1/contracts/counterparties", "GET", "Error al cargar las contrapartes")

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
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "No se pudo subir el logo")
  }
  return res.json()
}

export const getLogo = async (logoId: string) =>
  (await request<{ dataUrl: string }>(`/api/v1/contracts/logos/${logoId}`, "GET", "No se pudo cargar el logo")).dataUrl
