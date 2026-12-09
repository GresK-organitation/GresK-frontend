import { editorialStatusBadge } from "../components/ui/editorial"
import type { ContractStatus } from "./api/contracts"
import type { ContractVersionStatus } from "./api/contract-versions"

export const CONTRACT_STATUS_LABEL: Record<ContractStatus, string> = {
  DRAFT: "Borrador",
  SENT: "Pendiente de firma",
  DELIVERED: "Pendiente de firma",
  SIGNED: "Firmado",
  ARCHIVED: "Archivado",
  CANCELLED: "Cancelado",
  VOIDED: "Anulado",
}

/** Las cuatro etapas que ve la promotora; el backend distingue siete estados. */
export type ContractStage = "draft" | "pending" | "signed" | "closed"

export function contractStage(status: ContractStatus): ContractStage {
  if (status === "DRAFT") return "draft"
  if (status === "SENT" || status === "DELIVERED") return "pending"
  return status === "SIGNED" ? "signed" : "closed"
}

export const CONTRACT_STATUS_STYLE: Record<ContractStatus, string> = {
  DRAFT:     editorialStatusBadge("neutral"),
  SENT:      editorialStatusBadge("info"),
  DELIVERED: editorialStatusBadge("info"),
  SIGNED:    editorialStatusBadge("success"),
  ARCHIVED:  editorialStatusBadge("neutral"),
  CANCELLED: editorialStatusBadge("error"),
  VOIDED:    editorialStatusBadge("error"),
}

export const VERSION_STATUS_LABEL: Record<ContractVersionStatus, string> = {
  DRAFT_REVISION: "Borrador",
  SUPERSEDED: "Reemplazada",
  CURRENT: "Actual",
}

export const VERSION_STATUS_STYLE: Record<ContractVersionStatus, string> = {
  DRAFT_REVISION: editorialStatusBadge("neutral"),
  SUPERSEDED:     editorialStatusBadge("neutral"),
  CURRENT:        editorialStatusBadge("success"),
}
