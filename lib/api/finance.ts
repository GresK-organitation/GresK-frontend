import { authedFetch, apiError } from "./client"
import { allPages, type PageResponse } from "./page"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type CostCategory = "FIXED" | "VARIABLE"

export type CostSubcategory =
  | "ARTIST_FEE"
  | "VENUE_RENTAL"
  | "PRODUCTION"
  | "INSURANCE"
  | "VAT_TAX"
  | "SGAE_ROYALTIES"
  | "TICKETING_COMMISSION"
  | "BAR_PERCENTAGE"
  | "OTHER"

export type SettlementDealType =
  | "FLAT_FEE"
  | "VERSUS"
  | "DOOR_SPLIT"
  | "GUARANTEED_MIN_PLUS_PERCENTAGE"

export type SettlementStatus = "DRAFT" | "APPROVED" | "PAID" | "VOIDED"

export type InstallmentStatus = "PENDING" | "PAID" | "CANCELLED"

// Informativo — el backend lo devuelve pero nunca se envía en un request.
export type InstallmentPurpose = "DEPOSIT" | "BALANCE"

export type WithholdingKind =
  | "NONE"
  | "IRPF_DOMESTIC"
  | "IRNR_NON_RESIDENT"
  | "EU_REVERSE_CHARGE"

export type SalesInvoiceStatus = "ISSUED" | "PAID" | "CANCELLED"

export type SupplierInvoiceStatus = "PENDING_REVIEW" | "VALIDATED" | "DISPUTED" | "PAID"

/** Todas las páginas de un listado. */
function listAll<T>(path: string, errorText: string): Promise<T[]> {
  return allPages(async (page, size): Promise<PageResponse<T>> => {
    const res = await authedFetch(`${path}?page=${page}&size=${size}`)
    if (!res.ok) throw await apiError(res, errorText)
    return res.json()
  })
}

// ── 1. EventFinancialPlan — Presupuesto y P&L ──────────────────────────────────

export interface CostLine {
  id: string
  category: CostCategory
  subcategory: CostSubcategory
  description: string | null
  budgetedAmount: number | null
  variablePercentage: number | null
  /** `null` si no hay importe. */
  currency: string | null
}

export interface EventFinancialPlanResponse {
  id: string
  linkedEventId: string
  deviationThresholdPercentage: number
  costLines: CostLine[]
}

export interface CreateEventPlanRequest {
  deviationThresholdPercentage?: number
}

export interface CostLinePayload {
  category: CostCategory
  subcategory: CostSubcategory
  description: string
  budgetedAmount?: number | null
  variablePercentage?: number | null
  currency?: string
}

export interface EventPnlResponse {
  grossRevenue: number
  totalFixedCosts: number
  totalVariableCosts: number
  // Puede ser negativo (pérdida). Usa el `currency` de este mismo objeto —
  // a diferencia del resto de importes, no lleva su propio par {amount,currency}.
  netProfit: number
  currency: string
  costBreakdown: Partial<Record<CostSubcategory, number>>
  ticketsSold: number
}

export async function createEventPlan(
  eventId: string,
  payload?: CreateEventPlanRequest,
): Promise<EventFinancialPlanResponse> {
  const res = await authedFetch(`/api/v1/finance/events/${eventId}/plan`, {
    method: "POST",
    body: JSON.stringify(payload ?? {}),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al crear el presupuesto")
  }
  return res.json()
}

export async function addCostLine(
  planId: string,
  payload: CostLinePayload,
): Promise<CostLine> {
  const res = await authedFetch(`/api/v1/finance/plans/${planId}/cost-lines`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al añadir la línea de coste")
  }
  return res.json()
}

export async function updateCostLine(
  planId: string,
  costLineId: string,
  payload: CostLinePayload,
): Promise<CostLine> {
  const res = await authedFetch(`/api/v1/finance/plans/${planId}/cost-lines/${costLineId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al actualizar la línea de coste")
  }
  return res.json()
}

export async function deleteCostLine(planId: string, costLineId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/finance/plans/${planId}/cost-lines/${costLineId}`, {
    method: "DELETE",
  })
  if (!res.ok) {
    throw await apiError(res, "Error al eliminar la línea de coste")
  }
}

export async function getEventPlan(eventId: string): Promise<EventFinancialPlanResponse> {
  const res = await authedFetch(`/api/v1/finance/events/${eventId}/plan`)
  if (!res.ok) {
    throw await apiError(res, "Error al cargar el presupuesto")
  }
  return res.json()
}

export async function getEventPnl(eventId: string): Promise<EventPnlResponse> {
  const res = await authedFetch(`/api/v1/finance/events/${eventId}/pnl`)
  if (!res.ok) {
    throw await apiError(res, "Error al cargar el P&L")
  }
  return res.json()
}

// ── 2. Settlement — Motor de liquidaciones ─────────────────────────────────────

export interface CreateSettlementAgreementRequest {
  linkedContractId: string
  dealType: SettlementDealType
  guaranteedAmount?: number | null
  artistPercentage?: number | null
  revenueThreshold?: number | null
}

/** Lo pactado con el artista. Todavía no tiene cálculo. */
export interface SettlementAgreementResponse {
  id: string
  linkedContractId: string
  linkedEventId: string
  dealType: SettlementDealType
  guaranteedAmount: number | null
  artistPercentage: number | null
  revenueThreshold: number | null
  currency: string
  contractFeeSnapshot: number | null
  artistNameSnapshot: string | null
  status: "ACTIVE" | "VOIDED"
}

/** El cálculo de un acuerdo. `id` es el de la liquidación; para recalcular hace falta `settlementAgreementId`. */
export interface SettlementResponse {
  id: string
  settlementAgreementId: string
  linkedContractId: string
  linkedEventId: string
  artistName: string | null
  dealType: SettlementDealType
  status: SettlementStatus
  currency: string
  guaranteedAmount: number | null
  artistPercentage: number | null
  revenueThreshold: number | null
  grossBoxOffice: number
  netBoxOffice: number
  ticketingCommissionDeducted: number
  guaranteedComponent: number | null
  percentageComponent: number | null
  artistPayableAmount: number
  calculatedAt: string
  approvedAt: string | null
}

export async function createSettlementAgreement(
  payload: CreateSettlementAgreementRequest,
): Promise<SettlementAgreementResponse> {
  const res = await authedFetch("/api/v1/finance/settlements/agreements", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al crear el acuerdo de liquidación")
  }
  return res.json()
}

export async function voidSettlementAgreement(agreementId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/finance/settlements/agreements/${agreementId}`, {
    method: "DELETE",
  })
  if (!res.ok) {
    throw await apiError(res, "Error al anular el acuerdo")
  }
}

export async function calculateSettlement(agreementId: string): Promise<SettlementResponse> {
  const res = await authedFetch(`/api/v1/finance/settlements/agreements/${agreementId}/calculate`, {
    method: "POST",
  })
  if (!res.ok) {
    throw await apiError(res, "Error al calcular la liquidación")
  }
  return res.json()
}

export async function approveSettlement(settlementId: string): Promise<SettlementResponse> {
  const res = await authedFetch(`/api/v1/finance/settlements/${settlementId}/approve`, {
    method: "POST",
  })
  if (!res.ok) {
    throw await apiError(res, "Error al aprobar la liquidación")
  }
  return res.json()
}

export async function voidSettlement(settlementId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/finance/settlements/${settlementId}/void`, {
    method: "POST",
  })
  if (!res.ok) {
    throw await apiError(res, "Error al anular la liquidación")
  }
}

export async function getSettlement(settlementId: string): Promise<SettlementResponse> {
  const res = await authedFetch(`/api/v1/finance/settlements/${settlementId}`)
  if (!res.ok) {
    throw await apiError(res, "Liquidación no encontrada")
  }
  return res.json()
}

export function getSettlements(): Promise<SettlementResponse[]> {
  return listAll("/api/v1/finance/settlements", "Error al cargar las liquidaciones")
}

// ── 3. PaymentInstallment — Depósitos, saldos y retenciones ────────────────────

export interface CreateDepositRequest {
  linkedContractId: string
  amount: number
  currency?: string
  dueDate: string
  description: string
}

export interface PayInstallmentRequest {
  paidDate: string
  paymentMethod: string
  withholdingKind?: WithholdingKind
  withholdingRatePercentage?: number
  exemptionReason?: string
}

export interface PaymentInstallmentResponse {
  id: string
  linkedContractId: string
  linkedSettlementId: string | null
  purpose: InstallmentPurpose
  amount: number
  currency: string
  dueDate: string
  paidDate: string | null
  paymentMethod: string | null
  status: InstallmentStatus
  description: string | null
  /** `null` hasta que se paga. */
  withholding: WithholdingResponse | null
}

export interface CalculateWithholdingRequest {
  taxBaseAmount: number
  currency?: string
  withholdingKind: WithholdingKind
  ratePercentageOverride?: number
  exemptionReason?: string
}

export interface WithholdingResponse {
  kind: WithholdingKind
  ratePercentage: number
  taxBaseAmount: number
  withheldAmount: number
  /** Lo que cobra el artista. */
  netAmount: number
  currency: string
  exemptionReason: string | null
}

export async function createDeposit(
  payload: CreateDepositRequest,
): Promise<PaymentInstallmentResponse> {
  const res = await authedFetch("/api/v1/finance/installments/deposits", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al registrar el depósito")
  }
  return res.json()
}

export async function payInstallment(
  id: string,
  payload: PayInstallmentRequest,
): Promise<PaymentInstallmentResponse> {
  const res = await authedFetch(`/api/v1/finance/installments/${id}/pay`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al registrar el pago")
  }
  return res.json()
}

export async function cancelInstallment(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/finance/installments/${id}/cancel`, {
    method: "POST",
  })
  if (!res.ok) {
    throw await apiError(res, "Error al cancelar el plazo")
  }
}

export function getContractInstallments(contractId: string): Promise<PaymentInstallmentResponse[]> {
  return listAll(`/api/v1/finance/installments/contracts/${contractId}`, "Error al cargar el calendario de pagos")
}

export async function calculateWithholding(
  payload: CalculateWithholdingRequest,
): Promise<WithholdingResponse> {
  const res = await authedFetch("/api/v1/finance/installments/withholding/calculate", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al calcular la retención")
  }
  return res.json()
}

// ── 4. Invoice — Facturas de venta ─────────────────────────────────────────────

export interface InvoiceLinePayload {
  description: string
  quantity: number
  unitPriceAmount: number
  taxRatePercentage: number
}

export interface CreateInvoiceRequest {
  linkedEventId: string
  recipientName: string
  recipientTaxId: string
  recipientAddress: string
  recipientCountry: string
  recipientEmail?: string
  currency?: string
  lines: InvoiceLinePayload[]
  issueDate: string
  dueDate: string
}

export interface InvoiceParty {
  name: string | null
  taxId: string | null
  address: string | null
  country: string | null
  email: string | null
}

export interface InvoiceResponse {
  id: string
  linkedEventId: string
  /** Correlativo por serie y año: `INV-2026-007`, `RECT-2026-001`. */
  invoiceNumber: string
  issuer: InvoiceParty
  recipient: InvoiceParty
  currency: string
  lines: (InvoiceLinePayload & { lineTotal: number })[]
  taxes: { ratePercentage: number; base: number; amount: number }[]
  issueDate: string | null
  dueDate: string | null
  status: SalesInvoiceStatus
  subtotal: number
  taxAmount: number
  /** Negativo en las rectificativas. */
  total: number
  /** La factura que corrige; `null` si no es una rectificativa. */
  rectification: { invoiceId: string; invoiceNumber: string; reason: string } | null
}

export async function createInvoice(payload: CreateInvoiceRequest): Promise<InvoiceResponse> {
  const res = await authedFetch("/api/v1/finance/invoices", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al crear la factura")
  }
  return res.json()
}

/** Anula una factura emitiendo su rectificativa, que es la que se devuelve. */
export async function rectifyInvoice(id: string, reason: string): Promise<InvoiceResponse> {
  const res = await authedFetch(`/api/v1/finance/invoices/${id}/rectify`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al anular la factura")
  }
  return res.json()
}

export async function markInvoicePaid(id: string): Promise<InvoiceResponse> {
  const res = await authedFetch(`/api/v1/finance/invoices/${id}/mark-paid`, { method: "POST" })
  if (!res.ok) {
    throw await apiError(res, "Error al marcar la factura como pagada")
  }
  return res.json()
}

export async function downloadInvoicePdf({ id, invoiceNumber }: Pick<InvoiceResponse, "id" | "invoiceNumber">): Promise<void> {
  const res = await authedFetch(`/api/v1/finance/invoices/${id}/pdf`)
  if (!res.ok) throw await apiError(res, "Error al descargar el PDF")
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${invoiceNumber}.pdf`
  a.click()
  URL.revokeObjectURL(url)
}

export function getEventInvoices(eventId: string): Promise<InvoiceResponse[]> {
  return listAll(`/api/v1/finance/invoices/events/${eventId}`, "Error al cargar las facturas")
}

// ── 5. SupplierInvoice — Facturas de proveedor ─────────────────────────────────

export interface CreateSupplierInvoiceRequest {
  linkedEventId: string
  linkedCostLineId: string
  supplierName: string
  supplierTaxId: string
  supplierAddress: string
  supplierCountry: string
  supplierEmail: string
  supplierInvoiceNumber: string
  amount: number
  taxAmount: number
  currency?: string
  issueDate: string
  dueDate: string
}

export interface SupplierInvoiceResponse {
  id: string
  linkedEventId: string
  linkedCostLineId: string
  supplierName: string
  supplierTaxId: string
  supplierAddress: string
  supplierCountry: string
  supplierEmail: string
  supplierInvoiceNumber: string
  amount: number
  /** El importe va sin IVA y el total, con él. */
  taxAmount: number
  total: number
  currency: string
  issueDate: string | null
  dueDate: string | null
  status: SupplierInvoiceStatus
  disputeReason: string | null
  /** Sin IVA; `null` si el coste era un porcentaje de la taquilla. */
  budgetedAmountSnapshot: number | null
  deviationExceedsThreshold: boolean
  deviationPercentage: number | null
}

export async function createSupplierInvoice(
  payload: CreateSupplierInvoiceRequest,
): Promise<SupplierInvoiceResponse> {
  const res = await authedFetch("/api/v1/finance/supplier-invoices", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al registrar la factura de proveedor")
  }
  return res.json()
}

export async function validateSupplierInvoice(id: string): Promise<SupplierInvoiceResponse> {
  const res = await authedFetch(`/api/v1/finance/supplier-invoices/${id}/validate`, {
    method: "POST",
  })
  if (!res.ok) {
    throw await apiError(res, "Error al validar la factura")
  }
  return res.json()
}

export async function disputeSupplierInvoice(
  id: string,
  reason?: string,
): Promise<SupplierInvoiceResponse> {
  const res = await authedFetch(`/api/v1/finance/supplier-invoices/${id}/dispute`, {
    method: "POST",
    body: JSON.stringify(reason ? { reason } : {}),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al disputar la factura")
  }
  return res.json()
}

export async function markSupplierInvoicePaid(id: string): Promise<SupplierInvoiceResponse> {
  const res = await authedFetch(`/api/v1/finance/supplier-invoices/${id}/mark-paid`, {
    method: "POST",
  })
  if (!res.ok) {
    throw await apiError(res, "Error al marcar la factura como pagada")
  }
  return res.json()
}

export function getEventSupplierInvoices(eventId: string): Promise<SupplierInvoiceResponse[]> {
  return listAll(`/api/v1/finance/supplier-invoices/events/${eventId}`, "Error al cargar las facturas de proveedor")
}
