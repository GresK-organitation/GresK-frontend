import { apiError, authedFetch, request } from "./client"
import { allPages } from "./page"
import type {
  CalculateWithholdingRequest,
  CostLine,
  CostLinePayload,
  CorrectSettlementRequest,
  CreateDepositRequest,
  CreateEventPlanRequest,
  CreateInvoiceRequest,
  CreateSettlementAgreementRequest,
  CreateSupplierInvoiceRequest,
  EventFinancialPlanResponse,
  EventPnlResponse,
  InvoiceResponse,
  PayInstallmentRequest,
  PaymentInstallmentResponse,
  SettlementAgreementResponse,
  SettlementResponse,
  SupplierInvoiceResponse,
  WithholdingResponse,
} from "./types/finance"
import type { PageResponse } from "./types/page"

/** Todas las páginas de un listado. */
function listAll<T>(path: string, errorText: string): Promise<T[]> {
  return allPages(async (page, size): Promise<PageResponse<T>> => {
    return request<PageResponse<T>>(`${path}?page=${page}&size=${size}`, errorText)
  })
}

export async function createEventPlan(
  eventId: string,
  payload?: CreateEventPlanRequest,
): Promise<EventFinancialPlanResponse> {
  return request<EventFinancialPlanResponse>(`/api/v1/finance/events/${eventId}/plan`, "Error al crear el presupuesto", "POST", payload ?? {})
}

export async function addCostLine(
  planId: string,
  payload: CostLinePayload,
): Promise<CostLine> {
  return request<CostLine>(`/api/v1/finance/plans/${planId}/cost-lines`, "Error al añadir la línea de coste", "POST", payload)
}

export async function updateCostLine(
  planId: string,
  costLineId: string,
  payload: CostLinePayload,
): Promise<CostLine> {
  return request<CostLine>(`/api/v1/finance/plans/${planId}/cost-lines/${costLineId}`, "Error al actualizar la línea de coste", "PUT", payload)
}

export async function deleteCostLine(planId: string, costLineId: string): Promise<void> {
  await request(`/api/v1/finance/plans/${planId}/cost-lines/${costLineId}`, "Error al eliminar la línea de coste", "DELETE")
}

export async function getEventPlan(eventId: string): Promise<EventFinancialPlanResponse> {
  return request<EventFinancialPlanResponse>(`/api/v1/finance/events/${eventId}/plan`, "Error al cargar el presupuesto")
}

export async function getEventPnl(eventId: string): Promise<EventPnlResponse> {
  return request<EventPnlResponse>(`/api/v1/finance/events/${eventId}/pnl`, "Error al cargar el P&L")
}

export async function createSettlementAgreement(
  payload: CreateSettlementAgreementRequest,
): Promise<SettlementAgreementResponse> {
  return request<SettlementAgreementResponse>("/api/v1/finance/settlements/agreements", "Error al crear el acuerdo de liquidación", "POST", payload)
}

export async function voidSettlementAgreement(agreementId: string): Promise<void> {
  await request(`/api/v1/finance/settlements/agreements/${agreementId}`, "Error al anular el acuerdo", "DELETE")
}

/** @param ticketingCommission sin IVA; sin indicar, la que esté apuntada en los gastos (`TICKETING_COMMISSION_MISSING` si no hay ninguna) */
export async function calculateSettlement(agreementId: string, ticketingCommission?: number): Promise<SettlementResponse> {
  return request<SettlementResponse>(
    `/api/v1/finance/settlements/agreements/${agreementId}/calculate`,
    "Error al calcular la liquidación",
    "POST",
    ticketingCommission === undefined ? undefined : { ticketingCommission },
  )
}

/** Anula una liquidación sin pagar y devuelve la que la sustituye, en borrador. */
export async function correctSettlement(settlementId: string, payload: CorrectSettlementRequest): Promise<SettlementResponse> {
  return request<SettlementResponse>(`/api/v1/finance/settlements/${settlementId}/correct`, "Error al corregir la liquidación", "POST", payload)
}

export async function approveSettlement(settlementId: string): Promise<SettlementResponse> {
  return request<SettlementResponse>(`/api/v1/finance/settlements/${settlementId}/approve`, "Error al aprobar la liquidación", "POST")
}

export async function voidSettlement(settlementId: string): Promise<void> {
  await request(`/api/v1/finance/settlements/${settlementId}/void`, "Error al anular la liquidación", "POST")
}

export async function getSettlement(settlementId: string): Promise<SettlementResponse> {
  return request<SettlementResponse>(`/api/v1/finance/settlements/${settlementId}`, "Liquidación no encontrada")
}

export function getSettlements(): Promise<SettlementResponse[]> {
  return listAll("/api/v1/finance/settlements", "Error al cargar las liquidaciones")
}

export async function createDeposit(
  payload: CreateDepositRequest,
): Promise<PaymentInstallmentResponse> {
  return request<PaymentInstallmentResponse>("/api/v1/finance/installments/deposits", "Error al registrar el depósito", "POST", payload)
}

export async function payInstallment(
  id: string,
  payload: PayInstallmentRequest,
): Promise<PaymentInstallmentResponse> {
  return request<PaymentInstallmentResponse>(`/api/v1/finance/installments/${id}/pay`, "Error al registrar el pago", "POST", payload)
}

export async function cancelInstallment(id: string): Promise<void> {
  await request(`/api/v1/finance/installments/${id}/cancel`, "Error al cancelar el plazo", "POST")
}

export function getContractInstallments(contractId: string): Promise<PaymentInstallmentResponse[]> {
  return listAll(`/api/v1/finance/installments/contracts/${contractId}`, "Error al cargar el calendario de pagos")
}

export async function calculateWithholding(
  payload: CalculateWithholdingRequest,
): Promise<WithholdingResponse> {
  return request<WithholdingResponse>("/api/v1/finance/installments/withholding/calculate", "Error al calcular la retención", "POST", payload)
}

export async function createInvoice(payload: CreateInvoiceRequest): Promise<InvoiceResponse> {
  return request<InvoiceResponse>("/api/v1/finance/invoices", "Error al crear la factura", "POST", payload)
}

/** Anula una factura emitiendo su rectificativa, que es la que se devuelve. */
export async function rectifyInvoice(id: string, reason: string): Promise<InvoiceResponse> {
  return request<InvoiceResponse>(`/api/v1/finance/invoices/${id}/rectify`, "Error al anular la factura", "POST", { reason })
}

export async function markInvoicePaid(id: string): Promise<InvoiceResponse> {
  return request<InvoiceResponse>(`/api/v1/finance/invoices/${id}/mark-paid`, "Error al marcar la factura como pagada", "POST")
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

export async function createSupplierInvoice(
  payload: CreateSupplierInvoiceRequest,
): Promise<SupplierInvoiceResponse> {
  return request<SupplierInvoiceResponse>("/api/v1/finance/supplier-invoices", "Error al registrar la factura de proveedor", "POST", payload)
}

export async function validateSupplierInvoice(id: string): Promise<SupplierInvoiceResponse> {
  return request<SupplierInvoiceResponse>(`/api/v1/finance/supplier-invoices/${id}/validate`, "Error al validar la factura", "POST")
}

export async function disputeSupplierInvoice(
  id: string,
  reason?: string,
): Promise<SupplierInvoiceResponse> {
  return request<SupplierInvoiceResponse>(`/api/v1/finance/supplier-invoices/${id}/dispute`, "Error al disputar la factura", "POST", reason ? { reason } : {})
}

export async function markSupplierInvoicePaid(id: string): Promise<SupplierInvoiceResponse> {
  return request<SupplierInvoiceResponse>(`/api/v1/finance/supplier-invoices/${id}/mark-paid`, "Error al marcar la factura como pagada", "POST")
}

export function getEventSupplierInvoices(eventId: string): Promise<SupplierInvoiceResponse[]> {
  return listAll(`/api/v1/finance/supplier-invoices/events/${eventId}`, "Error al cargar las facturas de proveedor")
}
