import { apiError, authedFetch, request } from "./client"
import type { ExpenseDraft, ExpenseRegister, ProductionExpenses } from "./types/expense"

export const getExpenses = (showId: string) =>
  request<ExpenseRegister>(`/api/v1/shows/${showId}/expenses`, "No se pudieron cargar los gastos.")

/** Gastos de todas las producciones: totales y lo que queda abierto. */
export const getExpensesSummary = () =>
  request<ProductionExpenses[]>("/api/v1/expenses/summary", "No se pudieron cargar los gastos.")

export const createExpense = (showId: string, draft: ExpenseDraft) =>
  request<{ id: string; register: ExpenseRegister }>(`/api/v1/shows/${showId}/expenses`, "No se pudo guardar el gasto.", "POST", draft)

export const updateExpense = (showId: string, id: string, draft: ExpenseDraft) =>
  request<ExpenseRegister>(`/api/v1/shows/${showId}/expenses/${id}`, "No se pudo guardar el gasto.", "PUT", draft)

export const deleteExpense = (showId: string, id: string) =>
  request<ExpenseRegister>(`/api/v1/shows/${showId}/expenses/${id}`, "No se pudo borrar el gasto.", "DELETE")

export const approveExpense = (showId: string, id: string) =>
  request<ExpenseRegister>(`/api/v1/shows/${showId}/expenses/${id}/approve`, "No se pudo aprobar el gasto.", "POST")

/** Un paso atrás: pagado → aprobado, aprobado → por revisar. */
export const reopenExpense = (showId: string, id: string) =>
  request<ExpenseRegister>(`/api/v1/shows/${showId}/expenses/${id}/reopen`, "No se pudo deshacer.", "POST")

export const payExpenses = (showId: string, ids: string[], paidDate: string, method: string) =>
  request<ExpenseRegister>(`/api/v1/shows/${showId}/expenses/pay`, "No se pudieron anotar los pagos.", "POST", { ids, paidDate, method })

export const importSimulatorCosts = (showId: string) =>
  request<ExpenseRegister>(`/api/v1/shows/${showId}/expenses/import-simulator`, "No se pudieron copiar los costes.", "POST")

export async function uploadExpenseDocument(showId: string, id: string, file: File): Promise<ExpenseRegister> {
  const form = new FormData()
  form.append("file", file)
  const res = await authedFetch(`/api/v1/shows/${showId}/expenses/${id}/document`, { method: "POST", body: form })
  if (!res.ok) throw await apiError(res, "No se pudo subir la factura.")
  return res.json()
}

/** El backend firma una URL temporal y el navegador baja el fichero directamente. */
export async function downloadExpenseDocument(showId: string, id: string): Promise<void> {
  const { url } = await request<{ url: string }>(`/api/v1/shows/${showId}/expenses/${id}/document`, "No se pudo preparar la descarga.")
  const link = document.createElement("a")
  link.href = url
  link.rel = "noopener"
  document.body.appendChild(link)
  link.click()
  link.remove()
}

export const closeProduction = (showId: string, attendance: number, revenue: number) =>
  request<ExpenseRegister>(`/api/v1/shows/${showId}/close`, "No se pudo cerrar la producción.", "POST", { attendance, revenue })
