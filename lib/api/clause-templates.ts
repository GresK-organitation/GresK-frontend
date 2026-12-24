import { authedFetch, apiError } from "./client"
import { allPages, type PageResponse } from "./page"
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

export interface SaveClauseTemplateRequest {
  category: ClauseCategory
  title: string
  contentTemplate: string
  applicableTypes: ContractType[]
  jurisdictionScope?: string | null
}

// ── API functions ─────────────────────────────────────────────────────────────

/** Con un tipo, las que valen para él: primero las de GresK y después las propias. Sin tipo, solo las propias. */
export async function getClauseTemplates(type?: ContractType): Promise<ClauseTemplate[]> {
  return allPages(async (page, size) => {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (type) params.set("type", type)
    const res = await authedFetch(`/api/v1/clause-templates?${params}`)
    if (!res.ok) {
      throw await apiError(res, "Error al cargar las cláusulas")
    }
    return (await res.json()) as PageResponse<ClauseTemplate>
  })
}

export async function createClauseTemplate(payload: SaveClauseTemplateRequest): Promise<ClauseTemplate> {
  const res = await authedFetch("/api/v1/clause-templates", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al crear la cláusula")
  }
  return res.json()
}

export async function updateClauseTemplate(
  id: string,
  payload: SaveClauseTemplateRequest,
): Promise<ClauseTemplate> {
  const res = await authedFetch(`/api/v1/clause-templates/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al actualizar la cláusula")
  }
  return res.json()
}

export async function deleteClauseTemplate(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/clause-templates/${id}`, { method: "DELETE" })
  if (!res.ok) {
    throw await apiError(res, "Error al eliminar la cláusula")
  }
}
