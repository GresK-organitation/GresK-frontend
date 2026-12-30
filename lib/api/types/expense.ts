import type { CostSubcategory } from "./finance"

/** MISSING = sin factura (o contrato sin firmar); REVIEW = por revisar; APPROVED = se puede pagar. */
export type ExpenseStatus = "MISSING" | "REVIEW" | "APPROVED" | "PAID"

/** `budget` y `actual` van sin IVA; `total`, `paid` y `pending`, con impuestos. */
export interface Expense {
  id: string
  showId: string
  /** Caché de un artista: sale de su contrato y aquí solo se completan IVA, retención, IBAN y nota. */
  fromContract: boolean
  category: CostSubcategory
  beneficiary: string
  concept: string | null
  budget: number | null
  /** Previsto como % de la taquilla. */
  budgetPercentage: number | null
  actual: number | null
  vatRate: number | null
  vatAmount: number
  withholdingRate: number | null
  withholdingAmount: number
  total: number
  paid: number
  pending: number
  nextPayment: { amount: number; label: string; installmentId: string | null } | null
  dueDate: string | null
  overdue: boolean
  status: ExpenseStatus
  note: string | null
  invoiceNumber: string | null
  iban: string | null
  documentName: string | null
  paidDate: string | null
  paymentMethod: string | null
  contract: {
    contractId: string
    reference: string
    contractStatus: string
    fee: number
    settlement: {
      id: string
      status: string
      dealType: string
      netBoxOffice: number | null
      guaranteed: number | null
      percentageComponent: number | null
      payable: number
    } | null
    installments: {
      id: string
      purpose: string
      description: string | null
      amount: number
      dueDate: string
      status: string
      paidDate: string | null
    }[]
  } | null
}

export interface ExpenseTotals {
  budget: number
  actual: number
  /** Lo previsto de los gastos que aún no tienen factura. */
  estimated: number
  paid: number
  pending: number
  missing: number
  toReview: number
  unpaid: number
}

export interface ExpenseProduction {
  id: string
  name: string
  status: string
  date: string | null
  eventId: string | null
  ticketsSold: number
  ticketsUsed: number
  /** La taquilla con su IVA. */
  grossBoxOffice: number
  ticketVatRate: number
  /** La taquilla sin IVA. */
  netBoxOffice: number
  /** Lo facturado a patrocinadores, barras o salas, sin IVA. */
  invoicedIncome: number
  currency: string
  closing: { attendance: number; revenue: number; costs: number; net: number; closedAt: string } | null
}

export interface ExpenseRegister {
  production: ExpenseProduction
  totals: ExpenseTotals
  expenses: Expense[]
  /** Lo que impide cerrar la producción; vacío = se puede cerrar. */
  closingBlockers: { message: string; expenseId: string | null }[]
}

export interface ExpenseDraft {
  category: CostSubcategory
  beneficiary: string
  concept?: string | null
  budgetAmount?: number | null
  budgetPercentage?: number | null
  actualAmount?: number | null
  vatRate?: number | null
  withholdingRate?: number | null
  dueDate?: string | null
  note?: string | null
  invoiceNumber?: string | null
  iban?: string | null
  emailAttachmentId?: string | null
  /** Para apuntarla aunque ya haya otra factura con ese número del mismo beneficiario. */
  confirmDuplicate?: boolean
}

export interface ProductionExpenses {
  production: ExpenseProduction
  totals: ExpenseTotals
  /** Los que aún no están pagados del todo. */
  open: Expense[]
}
