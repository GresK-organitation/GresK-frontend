import { authedFetch, apiError } from "./client"
import type { ContractParty, PerformanceDetails, PaymentTerm, ContractClause } from "./contracts"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type ContractVersionStatus = "DRAFT_REVISION" | "SUPERSEDED" | "CURRENT"

// ── Value objects ─────────────────────────────────────────────────────────────

export interface VersionFinancialTerms {
  feeAmount: number | null
  feeCurrency: string | null
  paymentTerms: PaymentTerm[]
}

// ── Response shapes ───────────────────────────────────────────────────────────

export interface ContractVersion {
  id: string
  versionNumber: number
  status: ContractVersionStatus
  partyA: ContractParty | null
  partyB: ContractParty | null
  performanceDetails: PerformanceDetails | null
  financialTerms: VersionFinancialTerms | null
  clauses: ContractClause[]
  changeSummary: string | null
  createdBy: string
  createdAt: string
}

// ── API functions ─────────────────────────────────────────────────────────────

export async function createContractVersion(
  contractId: string,
  changeSummary?: string,
): Promise<ContractVersion> {
  const res = await authedFetch(`/api/v1/contracts/${contractId}/versions`, {
    method: "POST",
    body: JSON.stringify(changeSummary ? { changeSummary } : {}),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al crear la versión")
  }
  return res.json()
}

export async function getContractVersions(contractId: string): Promise<ContractVersion[]> {
  const res = await authedFetch(`/api/v1/contracts/${contractId}/versions`)
  if (!res.ok) {
    throw await apiError(res, "Error al cargar el historial de versiones")
  }
  return res.json()
}

export async function getContractVersion(
  contractId: string,
  versionId: string,
): Promise<ContractVersion> {
  const res = await authedFetch(`/api/v1/contracts/${contractId}/versions/${versionId}`)
  if (!res.ok) {
    throw await apiError(res, "Versión no encontrada")
  }
  return res.json()
}
