import { ApiError } from "@/lib/api/client"
import { calculateSettlement, createSettlementAgreement, voidSettlementAgreement } from "@/lib/api/finance"
import type { PercentageBase, SettlementDealType, SettlementResponse, SettlementStatus, SettlementTerms } from "@/lib/api/types/finance"

export const DEAL_TYPE_LABEL: Record<SettlementDealType, string> = {
  FLAT_FEE: "Caché fijo",
  VERSUS: "Versus (fijo o %, lo que sea más)",
  DOOR_SPLIT: "Reparto de taquilla (%)",
  GUARANTEED_MIN_PLUS_PERCENTAGE: "Mínimo garantizado + %",
}

export const PERCENTAGE_BASE_LABEL: Record<PercentageBase, string> = {
  NET_BOX_OFFICE: "Taquilla sin IVA ni comisión de venta",
  BOX_OFFICE_WITHOUT_VAT: "Taquilla sin IVA",
  GROSS_BOX_OFFICE: "Taquilla con IVA",
}

export const SETTLEMENT_STATUS: Record<SettlementStatus, { label: string; className: string }> = {
  DRAFT: { label: "Borrador", className: "border border-black/40 bg-white text-black/60" },
  APPROVED: { label: "Aprobada", className: "border border-black bg-white text-black" },
  PAID: { label: "Pagada", className: "border border-black bg-black text-white" },
  VOIDED: { label: "Anulada", className: "border border-[#FF3B00] bg-white text-[#c42e00]" },
}

export const hasGuarantee = (type: SettlementDealType) => type !== "DOOR_SPLIT"
export const hasPercentage = (type: SettlementDealType) => type !== "FLAT_FEE"
export const hasThreshold = (type: SettlementDealType) => type === "GUARANTEED_MIN_PLUS_PERCENTAGE"

/** Falta saber cuánto cobra quien vende las entradas: no está apuntado en los gastos y cambia lo que le toca al artista. */
export const isCommissionMissing = (e: unknown) => e instanceof ApiError && e.code === "TICKETING_COMMISSION_MISSING"

/** Si lo que cobra el artista depende de la comisión de venta. */
export const usesCommission = (s: Pick<SettlementResponse, "dealType" | "percentageBase">) =>
  hasPercentage(s.dealType) && s.percentageBase === "NET_BOX_OFFICE"

/** Anota el acuerdo y calcula su liquidación. Si no se puede calcular, deshace el acuerdo: sin cálculo no saldría en la lista. */
export async function createSettlement(linkedContractId: string, terms: SettlementTerms, ticketingCommission?: number): Promise<SettlementResponse> {
  const agreement = await createSettlementAgreement({ linkedContractId, ...terms })
  try {
    return await calculateSettlement(agreement.id, ticketingCommission)
  } catch (e) {
    await voidSettlementAgreement(agreement.id).catch(() => {})
    throw e
  }
}
