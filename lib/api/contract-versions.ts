import { authedFetch, apiError } from "./client"
import { allPages, type PageResponse } from "./page"
import type { ContractParty, PerformanceDetails, PaymentTerm, ContractClause, WithholdingTax } from "./contracts"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type ContractVersionStatus = "SUPERSEDED" | "CURRENT"

// ── Response shapes ───────────────────────────────────────────────────────────

export interface ContractVersion {
  id: string
  versionNumber: number
  status: ContractVersionStatus
  partyA: ContractParty | null
  partyB: ContractParty | null
  performanceDetails: PerformanceDetails | null
  feeAmount: number | null
  feeCurrency: string
  paymentTerms: PaymentTerm[]
  withholdingTax: WithholdingTax | null
  clauses: ContractClause[]
  /** Estos tres, a `null` en las versiones guardadas antes de que se incluyeran. */
  jurisdiction: string | null
  contractCity: string | null
  contractDate: string | null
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

/** Las versiones guardadas, la última primero. */
export async function getContractVersions(contractId: string): Promise<ContractVersion[]> {
  return allPages(async (page, size) => {
    const res = await authedFetch(`/api/v1/contracts/${contractId}/versions?page=${page}&size=${size}`)
    if (!res.ok) {
      throw await apiError(res, "Error al cargar el historial de versiones")
    }
    return (await res.json()) as PageResponse<ContractVersion>
  })
}
