import { ApiException, authedFetch } from "./client"
import type { CostSubcategory } from "./finance"

// ── Gastos, pagos y cierre de una producción ──────────────────────────────────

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
  grossBoxOffice: number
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
}

async function request<T>(path: string, fallback: string, options?: RequestInit): Promise<T> {
  const res = await authedFetch(`/api/v1${path}`, options)
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new ApiException(res.status, body.error ?? fallback)
  }
  return res.json()
}

const post = (body?: unknown): RequestInit => ({ method: "POST", body: body === undefined ? undefined : JSON.stringify(body) })

export const getExpenses = (showId: string) =>
  request<ExpenseRegister>(`/shows/${showId}/expenses`, "No se pudieron cargar los gastos.")

export interface ProductionExpenses {
  production: ExpenseProduction
  totals: ExpenseTotals
  /** Los que aún no están pagados del todo. */
  open: Expense[]
}

/** Gastos de todas las producciones: totales y lo que queda abierto. */
export const getExpensesSummary = () =>
  request<ProductionExpenses[]>("/expenses/summary", "No se pudieron cargar los gastos.")

export const createExpense = (showId: string, draft: ExpenseDraft) =>
  request<{ id: string; register: ExpenseRegister }>(`/shows/${showId}/expenses`, "No se pudo guardar el gasto.", post(draft))

export const updateExpense = (showId: string, id: string, draft: ExpenseDraft) =>
  request<ExpenseRegister>(`/shows/${showId}/expenses/${id}`, "No se pudo guardar el gasto.", {
    method: "PUT",
    body: JSON.stringify(draft),
  })

export const deleteExpense = (showId: string, id: string) =>
  request<ExpenseRegister>(`/shows/${showId}/expenses/${id}`, "No se pudo borrar el gasto.", { method: "DELETE" })

export const approveExpense = (showId: string, id: string) =>
  request<ExpenseRegister>(`/shows/${showId}/expenses/${id}/approve`, "No se pudo aprobar el gasto.", post())

/** Un paso atrás: pagado → aprobado, aprobado → por revisar. */
export const reopenExpense = (showId: string, id: string) =>
  request<ExpenseRegister>(`/shows/${showId}/expenses/${id}/reopen`, "No se pudo deshacer.", post())

export const payExpenses = (showId: string, ids: string[], paidDate: string, method: string) =>
  request<ExpenseRegister>(`/shows/${showId}/expenses/pay`, "No se pudieron anotar los pagos.", post({ ids, paidDate, method }))

export const importSimulatorCosts = (showId: string) =>
  request<ExpenseRegister>(`/shows/${showId}/expenses/import-simulator`, "No se pudieron copiar los costes.", post())

export function uploadExpenseDocument(showId: string, id: string, file: File) {
  const form = new FormData()
  form.append("file", file)
  return request<ExpenseRegister>(`/shows/${showId}/expenses/${id}/document`, "No se pudo subir la factura.", {
    method: "POST",
    body: form,
  })
}

/** El backend firma una URL temporal y el navegador baja el fichero directamente. */
export async function downloadExpenseDocument(showId: string, id: string): Promise<void> {
  const { url } = await request<{ url: string }>(`/shows/${showId}/expenses/${id}/document`, "No se pudo preparar la descarga.")
  const link = document.createElement("a")
  link.href = url
  link.rel = "noopener"
  document.body.appendChild(link)
  link.click()
  link.remove()
}

export const closeProduction = (showId: string, attendance: number, revenue: number) =>
  request<ExpenseRegister>(`/shows/${showId}/close`, "No se pudo cerrar la producción.", post({ attendance, revenue }))
