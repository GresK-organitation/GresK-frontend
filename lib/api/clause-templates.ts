import { authedFetch, ApiException } from "./client"
import type { ContractType } from "./contracts"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type ClauseCategory =
  | "FORCE_MAJEURE"
  | "CANCELLATION"
  | "EXCLUSIVITY_TERRITORIAL"
  | "RIDER_ANNEX"
  | "PAYMENT"
  | "CONFIDENTIALITY"
  | "CUSTOM"

// ── Response shapes ───────────────────────────────────────────────────────────

export interface ClauseTemplate {
  id: string
  code: string
  category: ClauseCategory
  title: string
  contentTemplate: string
  applicableTypes: ContractType[]
  jurisdictionScope: string | null
  systemDefault: boolean
  version: number
  active: boolean
}

// ── Request shapes ────────────────────────────────────────────────────────────

export interface CreateClauseTemplateRequest {
  category: ClauseCategory
  title: string
  contentTemplate: string
  applicableTypes: ContractType[]
  jurisdictionScope?: string | null
}

export type UpdateClauseTemplateRequest = Partial<CreateClauseTemplateRequest>

// ── API functions ─────────────────────────────────────────────────────────────

export async function getClauseTemplates(type?: ContractType): Promise<ClauseTemplate[]> {
  const params = new URLSearchParams()
  if (type) params.set("type", type)
  const qs = params.toString() ? `?${params.toString()}` : ""
  const res = await authedFetch(`/api/v1/clause-templates${qs}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar las cláusulas")
  }
  return res.json()
}

export async function createClauseTemplate(payload: CreateClauseTemplateRequest): Promise<ClauseTemplate> {
  const res = await authedFetch("/api/v1/clause-templates", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al crear la cláusula")
  }
  return res.json()
}

export async function updateClauseTemplate(
  id: string,
  payload: UpdateClauseTemplateRequest,
): Promise<ClauseTemplate> {
  const res = await authedFetch(`/api/v1/clause-templates/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al actualizar la cláusula")
  }
  return res.json()
}

export async function deleteClauseTemplate(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/clause-templates/${id}`, { method: "DELETE" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al eliminar la cláusula")
  }
}
