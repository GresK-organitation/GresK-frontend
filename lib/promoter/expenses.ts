import type { Expense, ExpenseDraft, ExpenseRegister, ExpenseStatus } from "@/lib/api/types/expense"
import type { CostSubcategory } from "@/lib/api/types/finance"
import { editorialStatusBadge } from "@/components/ui/editorial"

export const EXPENSE_CATEGORIES: { value: CostSubcategory; label: string }[] = [
  { value: "VENUE_RENTAL", label: "Alquiler de sala" },
  { value: "PRODUCTION", label: "Sonido, luces y técnica" },
  { value: "ARTIST_FEE", label: "Artista sin contrato en Gresk" },
  { value: "INSURANCE", label: "Seguro" },
  { value: "SGAE_ROYALTIES", label: "Derechos de autor (SGAE)" },
  { value: "TICKETING_COMMISSION", label: "Comisión de venta de entradas" },
  { value: "BAR_PERCENTAGE", label: "Porcentaje de barra" },
  { value: "VAT_TAX", label: "Impuestos" },
  { value: "OTHER", label: "Otro" },
]

export const categoryLabel = (c: CostSubcategory) =>
  c === "ARTIST_FEE" ? "Caché" : EXPENSE_CATEGORIES.find((x) => x.value === c)?.label ?? "Otro"

const STATUS: Record<ExpenseStatus, { label: string; tone: Parameters<typeof editorialStatusBadge>[0] }> = {
  MISSING: { label: "Falta factura", tone: "neutral" },
  REVIEW: { label: "Por revisar", tone: "error" },
  APPROVED: { label: "Aprobado", tone: "info" },
  PAID: { label: "Pagado", tone: "success" },
}

export function expenseStatus(e: Expense) {
  const s = STATUS[e.status]
  const label = e.fromContract && e.status === "MISSING" ? "Falta firmar" : s.label
  return { label, className: `inline-block whitespace-nowrap ${editorialStatusBadge(s.tone)}` }
}

export function eur(n: number, currency = "EUR") {
  // useGrouping: en español los importes de cuatro cifras salen sin punto por defecto.
  return new Intl.NumberFormat("es-ES", { style: "currency", currency, useGrouping: "always" }).format(n)
}

export const day = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" })

export const percent = (n: number) => `${n.toLocaleString("es-ES", { maximumFractionDigits: 2 })} %`

export const formatIban = (iban: string) => iban.replace(/(.{4})(?=.)/g, "$1 ")

/** "1.234,56", "1234.56" o "1.234" → número; null si está vacío; NaN si no se entiende. */
export function parseAmount(text: string): number | null {
  const t = text.replace(/[\s€%]/g, "")
  if (!t) return null
  const normalized = t.includes(",")
    ? t.replace(/\./g, "").replace(",", ".")
    : /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, "") : t
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : NaN
}

export const amountText = (n: number | null | undefined) => (n == null ? "" : String(n).replace(".", ","))

export const isPayable = (e: Expense) => e.status === "APPROVED" && e.nextPayment !== null

/** Los datos editables de un gasto tal como están, para cambiar solo alguno. */
export const draftOf = (e: Expense): ExpenseDraft => ({
  category: e.category,
  beneficiary: e.beneficiary,
  concept: e.concept,
  budgetAmount: e.budgetPercentage != null ? null : e.budget,
  budgetPercentage: e.budgetPercentage,
  actualAmount: e.actual,
  vatRate: e.vatRate,
  withholdingRate: e.withholdingRate,
  dueDate: e.dueDate,
  note: e.note,
  invoiceNumber: e.invoiceNumber,
  iban: e.iban,
})

export type ExpenseFilter = "todos" | "pagar" | "resolver" | "pagados"

export interface ExpenseAlert {
  text: string
  expenseId?: string
  filter?: ExpenseFilter
}

const MAX_NAMED = 3

/** Lo que hay que resolver, de más a menos urgente. Cada gasto avisa una sola vez y los avisos repetidos se agrupan. */
export function expenseAlerts({ expenses }: ExpenseRegister): ExpenseAlert[] {
  const grouped = (rows: Expense[], one: (e: Expense) => string, many: string, filter: ExpenseFilter): ExpenseAlert[] =>
    rows.length > MAX_NAMED
      ? [{ text: `${rows.length} ${many}`, filter }]
      : rows.map((e) => ({ text: one(e), expenseId: e.id }))
  const late = (e: Expense) => (e.overdue && e.dueDate ? ` (venció el ${day(e.dueDate)})` : "")
  const approved = expenses.filter((e) => e.status === "APPROVED" && e.pending > 0)

  return [
    ...grouped(approved.filter((e) => e.overdue), (e) => `El pago a ${e.beneficiary} venció el ${day(e.dueDate!)}`, "pagos vencidos", "pagar"),
    ...grouped(
      expenses.filter((e) => e.status === "REVIEW"),
      (e) => (e.fromContract ? `Falta aprobar la liquidación de ${e.beneficiary}` : `Revisa la factura de ${e.beneficiary}`) + late(e),
      "gastos por revisar", "resolver",
    ),
    ...grouped(
      expenses.filter((e) => e.status === "MISSING"),
      (e) => (e.fromContract ? `Falta firmar el contrato de ${e.beneficiary}` : `Falta la factura de ${e.beneficiary}`),
      "gastos sin factura", "resolver",
    ),
    ...grouped(approved.filter((e) => !e.overdue && !e.iban), (e) => `Falta el IBAN de ${e.beneficiary}`, "gastos sin IBAN", "pagar"),
  ]
}
