export type ContractStatus = "DRAFT" | "SENT" | "DELIVERED" | "SIGNED" | "ARCHIVED" | "CANCELLED" | "VOIDED"

export type ContractType   = "PERFORMANCE" | "REPRESENTATION" | "TICKETING" | "PRIVATE_FESTIVAL"

export type WithholdingTaxType = "NONE" | "IRNR_NON_RESIDENT" | "IRPF_DOMESTIC" | "EU_REVERSE_CHARGE"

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
  hasSignedPdf: boolean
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

export interface ContractAuditEvent {
  id: string
  action: string
  actor: string
  occurredAt: string
  metadata: Record<string, unknown>
}

export interface Counterparty { artistId: string | null; party: ContractParty }

export interface Branding {
  logoId: string | null
  accentColor: string
  footerText: string | null
  logoDataUrl: string | null
}

// ── Versiones ───────────────────────────────────────────────────────────────

export type ContractVersionStatus = "SUPERSEDED" | "CURRENT"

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

// ── Plantillas de documento ─────────────────────────────────────────────────

/** Plantilla de contrato: tipo, cláusulas en orden y valores por defecto. */
export interface BlueprintInput {
  type: ContractType
  name: string
  clauses: { title: string; content: string }[]
  paymentTerms: PaymentTerm[]
  jurisdiction: string | null
  layout: ContractLayout | null
}

export interface Blueprint extends BlueprintInput {
  id: string
  system: boolean
}

// ── Plantillas de cláusulas ─────────────────────────────────────────────────

export type ClauseCategory =
  | "FORCE_MAJEURE"
  | "CANCELLATION"
  | "EXCLUSIVITY_TERRITORIAL"
  | "RIDER_ANNEX"
  | "PAYMENT"
  | "CONFIDENTIALITY"
  | "CUSTOM"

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

export interface SaveClauseTemplateRequest {
  category: ClauseCategory
  title: string
  contentTemplate: string
  applicableTypes: ContractType[]
  jurisdictionScope?: string | null
}
