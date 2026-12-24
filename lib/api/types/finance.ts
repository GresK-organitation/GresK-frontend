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
