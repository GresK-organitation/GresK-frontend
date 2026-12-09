import { authedFetch, ApiException, API_BASE_URL } from "./client"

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

export type SettlementStatus = "DRAFT" | "APPROVED" | "PAID" | "VOID"

export type InstallmentStatus = "PENDING" | "PAID" | "CANCELLED"

// Informativo — el backend lo devuelve pero nunca se envía en un request.
export type InstallmentPurpose = "DEPOSIT" | "BALANCE" | "AD_HOC"

export type WithholdingKind =
  | "NONE"
  | "IRPF_DOMESTIC"
  | "IRNR_NON_RESIDENT"
  | "EU_REVERSE_CHARGE"

export type SalesInvoiceStatus = "DRAFT" | "ISSUED" | "PAID" | "CANCELLED"

export type SupplierInvoiceStatus = "PENDING_REVIEW" | "VALIDATED" | "DISPUTED" | "PAID"

// ── 1. EventFinancialPlan — Presupuesto y P&L ──────────────────────────────────

export interface CostLine {
  id: string
  category: CostCategory
  subcategory: CostSubcategory
  description: string
  budgetedAmount: number | null
  variablePercentage: number | null
  currency: string
}

export interface EventFinancialPlanResponse {
  id: string
  eventId: string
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
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al crear el presupuesto")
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
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al añadir la línea de coste")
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
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al actualizar la línea de coste")
  }
  return res.json()
}

export async function deleteCostLine(planId: string, costLineId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/finance/plans/${planId}/cost-lines/${costLineId}`, {
    method: "DELETE",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al eliminar la línea de coste")
  }
}

// La guía no documenta un GET explícito del plan (solo el POST de creación y
// los endpoints de cost-lines por planId), pero es el contrapunto REST natural
// del POST de creación — se usa para recuperar `planId`/`costLines` en sesiones
// donde el plan ya existía de antes. Si el backend no lo expone, el llamador
// debe degradar con elegancia en vez de romper la página.
export async function getEventPlan(eventId: string): Promise<EventFinancialPlanResponse> {
  const res = await authedFetch(`/api/v1/finance/events/${eventId}/plan`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar el presupuesto")
  }
  return res.json()
}

export async function getEventPnl(eventId: string): Promise<EventPnlResponse> {
  const res = await authedFetch(`/api/v1/finance/events/${eventId}/pnl`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar el P&L")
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

// La guía distingue "agreement" (config, rutas /settlements/agreements/{id})
// de "settlement" (ciclo de vida, rutas /settlements/{id}), pero todo apunta a
// que es el mismo recurso con un único id — la creación del agreement ya deja
// un settlement en DRAFT — así que se modela con un solo `id` usado en ambos
// grupos de rutas. Ajustar si el backend real expone dos ids distintos.
export interface SettlementResponse {
  id: string
  linkedContractId: string
  dealType: SettlementDealType
  status: SettlementStatus
  currency: string
  guaranteedAmount: number | null
  artistPercentage: number | null
  revenueThreshold: number | null
  grossBoxOffice: number | null
  netBoxOffice: number | null
  ticketingCommissionDeducted: number | null
  guaranteedComponent: number | null
  percentageComponent: number | null
  artistPayableAmount: number | null
  createdAt: string
  updatedAt: string
}

export async function createSettlementAgreement(
  payload: CreateSettlementAgreementRequest,
): Promise<SettlementResponse> {
  const res = await authedFetch("/api/v1/finance/settlements/agreements", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al crear el acuerdo de liquidación")
  }
  return res.json()
}

export async function voidSettlementAgreement(agreementId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/finance/settlements/agreements/${agreementId}`, {
    method: "DELETE",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al anular el acuerdo")
  }
}

export async function calculateSettlement(agreementId: string): Promise<SettlementResponse> {
  const res = await authedFetch(`/api/v1/finance/settlements/agreements/${agreementId}/calculate`, {
    method: "POST",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al calcular la liquidación")
  }
  return res.json()
}

export async function approveSettlement(settlementId: string): Promise<SettlementResponse> {
  const res = await authedFetch(`/api/v1/finance/settlements/${settlementId}/approve`, {
    method: "POST",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al aprobar la liquidación")
  }
  return res.json()
}

export async function voidSettlement(settlementId: string): Promise<SettlementResponse> {
  const res = await authedFetch(`/api/v1/finance/settlements/${settlementId}/void`, {
    method: "POST",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al anular la liquidación")
  }
  return res.json()
}

export async function getSettlement(settlementId: string): Promise<SettlementResponse> {
  const res = await authedFetch(`/api/v1/finance/settlements/${settlementId}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Liquidación no encontrada")
  }
  return res.json()
}

export async function getSettlements(): Promise<SettlementResponse[]> {
  const res = await authedFetch("/api/v1/finance/settlements")
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar las liquidaciones")
  }
  return res.json()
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
  purpose: InstallmentPurpose
  amount: number
  currency: string
  dueDate: string
  paidDate: string | null
  paymentMethod: string | null
  status: InstallmentStatus
  description: string | null
  withholdingKind: WithholdingKind | null
  withholdingRatePercentage: number | null
  exemptionReason: string | null
}

export interface CalculateWithholdingRequest {
  taxBaseAmount: number
  currency?: string
  withholdingKind: WithholdingKind
  ratePercentageOverride?: number
  exemptionReason?: string
}

export interface WithholdingCalculationResponse {
  taxBaseAmount: number
  withholdingAmount: number
  netAmount: number
  ratePercentageApplied: number
  currency: string
}

export async function createDeposit(
  payload: CreateDepositRequest,
): Promise<PaymentInstallmentResponse> {
  const res = await authedFetch("/api/v1/finance/installments/deposits", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al registrar el depósito")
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
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al registrar el pago")
  }
  return res.json()
}

export async function cancelInstallment(id: string): Promise<PaymentInstallmentResponse> {
  const res = await authedFetch(`/api/v1/finance/installments/${id}/cancel`, {
    method: "POST",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cancelar el plazo")
  }
  return res.json()
}

export async function getContractInstallments(
  contractId: string,
): Promise<PaymentInstallmentResponse[]> {
  const res = await authedFetch(`/api/v1/finance/installments/contracts/${contractId}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar el calendario de pagos")
  }
  return res.json()
}

export async function calculateWithholding(
  payload: CalculateWithholdingRequest,
): Promise<WithholdingCalculationResponse> {
  const res = await authedFetch("/api/v1/finance/installments/withholding/calculate", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al calcular la retención")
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
  recipientEmail: string
  currency?: string
  lines: InvoiceLinePayload[]
  issueDate: string
  dueDate: string
}

export interface InvoiceResponse {
  id: string
  linkedEventId: string
  recipientName: string
  recipientTaxId: string
  recipientAddress: string
  recipientCountry: string
  recipientEmail: string
  currency: string
  lines: InvoiceLinePayload[]
  issueDate: string
  dueDate: string
  status: SalesInvoiceStatus
  subtotal: number
  taxTotal: number
  total: number
}

export async function createInvoice(payload: CreateInvoiceRequest): Promise<InvoiceResponse> {
  const res = await authedFetch("/api/v1/finance/invoices", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al crear la factura")
  }
  return res.json()
}

export async function cancelInvoice(id: string): Promise<InvoiceResponse> {
  const res = await authedFetch(`/api/v1/finance/invoices/${id}/cancel`, { method: "POST" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cancelar la factura")
  }
  return res.json()
}

export async function markInvoicePaid(id: string): Promise<InvoiceResponse> {
  const res = await authedFetch(`/api/v1/finance/invoices/${id}/mark-paid`, { method: "POST" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al marcar la factura como pagada")
  }
  return res.json()
}

export async function downloadInvoicePdf(id: string, recipientName: string): Promise<void> {
  const token = localStorage.getItem("gresk_token")
  const res = await fetch(`${API_BASE_URL}/api/v1/finance/invoices/${id}/pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) throw new ApiException(res.status, "Error al descargar el PDF")
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `factura-${recipientName.replace(/\s+/g, "-").toLowerCase()}-${id.slice(0, 8)}.pdf`
  a.click()
  URL.revokeObjectURL(url)
}

export async function getEventInvoices(eventId: string): Promise<InvoiceResponse[]> {
  const res = await authedFetch(`/api/v1/finance/invoices/events/${eventId}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar las facturas")
  }
  return res.json()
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
  taxAmount: number
  currency: string
  issueDate: string
  dueDate: string
  status: SupplierInvoiceStatus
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
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al registrar la factura de proveedor")
  }
  return res.json()
}

export async function validateSupplierInvoice(id: string): Promise<SupplierInvoiceResponse> {
  const res = await authedFetch(`/api/v1/finance/supplier-invoices/${id}/validate`, {
    method: "POST",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al validar la factura")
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
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al disputar la factura")
  }
  return res.json()
}

export async function markSupplierInvoicePaid(id: string): Promise<SupplierInvoiceResponse> {
  const res = await authedFetch(`/api/v1/finance/supplier-invoices/${id}/mark-paid`, {
    method: "POST",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al marcar la factura como pagada")
  }
  return res.json()
}

export async function getEventSupplierInvoices(
  eventId: string,
): Promise<SupplierInvoiceResponse[]> {
  const res = await authedFetch(`/api/v1/finance/supplier-invoices/events/${eventId}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar las facturas de proveedor")
  }
  return res.json()
}
