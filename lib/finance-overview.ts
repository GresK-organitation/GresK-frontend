import { ApiException } from "@/lib/api/client"
import { getContracts } from "@/lib/api/contracts"
import {
  getContractInstallments,
  getEventInvoices,
  getEventPnl,
  getEventSupplierInvoices,
  getSettlements,
  type EventPnlResponse,
  type InvoiceResponse,
  type PaymentInstallmentResponse,
  type SettlementResponse,
  type SupplierInvoiceResponse,
} from "@/lib/api/finance"
import type { PromoterEvent } from "@/lib/api/promoter"

// No existe un endpoint agregado de finanzas: se compone en cliente con una
// petición por evento. Se limita a los más recientes para acotar el fan-out.
const MAX_EVENTS = 30
const MAX_CONTRACTS = 30
const DUE_SOON_DAYS = 7
const BREAK_EVEN_ALERT_DAYS = 14

export type EventHealth = "profit" | "risk" | "loss" | "no-plan"

export interface EventFinanceRow {
  event: PromoterEvent
  pnl: EventPnlResponse | null
  totalCosts: number | null
  margin: number | null // 0–1 sobre ingresos brutos del P&L
  health: EventHealth
  breakEven: BreakEven | null
}

export interface BreakEven {
  breakEvenTickets: number
  missingTickets: number // 0 si ya se cubren costes
  covered: boolean
  upcoming: boolean
}

export interface CashFlowEntry {
  id: string
  date: string // ISO
  direction: "in" | "out"
  amount: number
  label: string
  detail: string
  overdue: boolean
  href: string
}

export type AttentionKind =
  | "supplier-review"
  | "supplier-disputed"
  | "supplier-deviation"
  | "supplier-overdue"
  | "supplier-due-soon"
  | "invoice-overdue"
  | "no-plan"
  | "break-even"
  | "settlement-pending"

export interface AttentionItem {
  id: string
  kind: AttentionKind
  title: string
  detail: string
  href: string
}

export interface FinanceOverview {
  rows: EventFinanceRow[]
  cashFlow: CashFlowEntry[]
  attention: AttentionItem[]
  netProfit: number
  totalCosts: number
  margin: number | null
  receivable: number
  payable: number
  eventsWithPlan: number
  eventsAnalyzed: number
  truncated: boolean
}

function daysUntil(iso: string, now: number): number {
  return Math.floor((+new Date(iso) - now) / 86_400_000)
}

// Entradas necesarias para cubrir costes: costes fijos / margen de contribución
// por entrada (ingreso medio − coste variable medio). Sin ventas se usa el precio
// del evento y se asume coste variable 0.
function breakEvenOf(
  event: PromoterEvent,
  pnl: EventPnlResponse | null,
  now: number,
): BreakEven | null {
  if (!pnl) return null
  const sold = pnl.ticketsSold || event.ticketsSold
  const revenuePerTicket = sold > 0 && pnl.grossRevenue > 0 ? pnl.grossRevenue / sold : event.price
  const variablePerTicket = sold > 0 ? pnl.totalVariableCosts / sold : 0
  const contribution = revenuePerTicket - variablePerTicket
  if (contribution <= 0) return null
  const breakEvenTickets = Math.ceil(pnl.totalFixedCosts / contribution)
  return {
    breakEvenTickets,
    missingTickets: Math.max(0, breakEvenTickets - sold),
    covered: sold >= breakEvenTickets,
    upcoming: +new Date(event.eventDate) >= now,
  }
}

function healthOf(pnl: EventPnlResponse | null): EventHealth {
  if (!pnl) return "no-plan"
  if (pnl.netProfit < 0) return "loss"
  const margin = pnl.grossRevenue > 0 ? pnl.netProfit / pnl.grossRevenue : 0
  return margin < 0.1 ? "risk" : "profit"
}

export async function loadFinanceOverview(
  allEvents: PromoterEvent[],
): Promise<FinanceOverview> {
  const now = Date.now()
  const candidates = allEvents
    .filter((e) => e.status !== "DRAFT" && e.status !== "CANCELLED")
    .sort((a, b) => +new Date(b.eventDate) - +new Date(a.eventDate))
  const events = candidates.slice(0, MAX_EVENTS)

  const [perEvent, settlements, installments] = await Promise.all([
    Promise.all(
      events.map(async (event) => {
        const [pnl, invoices, supplier] = await Promise.all([
          getEventPnl(event.id).catch((e: unknown) => {
            if (e instanceof ApiException && e.status === 404) return null
            return null
          }),
          getEventInvoices(event.id).catch((): InvoiceResponse[] => []),
          getEventSupplierInvoices(event.id).catch((): SupplierInvoiceResponse[] => []),
        ])
        return { event, pnl, invoices, supplier }
      }),
    ),
    getSettlements().catch((): SettlementResponse[] => []),
    getContracts("SIGNED")
      .then((cs) =>
        Promise.all(
          cs.slice(0, MAX_CONTRACTS).map((c) =>
            getContractInstallments(c.id)
              .then((list) => list.map((i) => ({ i, ref: c.referenceNumber, party: c.partyBName })))
              .catch(() => []),
          ),
        ),
      )
      .then((nested) => nested.flat())
      .catch(() => [] as { i: PaymentInstallmentResponse; ref: string; party: string | null }[]),
  ])

  const rows: EventFinanceRow[] = []
  const attention: AttentionItem[] = []
  const cashFlow: CashFlowEntry[] = []
  let netProfit = 0
  let totalCosts = 0
  let grossWithPlan = 0
  let receivable = 0
  let payable = 0
  let eventsWithPlan = 0

  for (const { event, pnl, invoices, supplier } of perEvent) {
    const costs = pnl ? pnl.totalFixedCosts + pnl.totalVariableCosts : null
    rows.push({
      event,
      pnl,
      totalCosts: costs,
      margin: pnl && pnl.grossRevenue > 0 ? pnl.netProfit / pnl.grossRevenue : null,
      health: healthOf(pnl),
      breakEven: breakEvenOf(event, pnl, now),
    })

    const href = `/promoter/finance/${event.id}`

    const be = rows[rows.length - 1].breakEven
    if (be?.upcoming && !be.covered) {
      const daysToEvent = daysUntil(event.eventDate, now)
      if (daysToEvent <= BREAK_EVEN_ALERT_DAYS) {
        attention.push({
          id: `be-${event.id}`,
          kind: "break-even",
          title: event.title,
          detail: `Faltan ${be.missingTickets} entradas para cubrir costes · evento en ${Math.max(daysToEvent, 0)} d`,
          href,
        })
      }
    }

    if (pnl) {
      eventsWithPlan++
      netProfit += pnl.netProfit
      totalCosts += costs ?? 0
      grossWithPlan += pnl.grossRevenue
    } else if (event.ticketsSold > 0) {
      attention.push({
        id: `no-plan-${event.id}`,
        kind: "no-plan",
        title: event.title,
        detail: "Vende entradas pero no tiene plan de costes",
        href,
      })
    }

    for (const inv of invoices) {
      if (inv.status !== "ISSUED") continue
      receivable += inv.total
      cashFlow.push({
        id: `cf-inv-${inv.id}`,
        date: inv.dueDate,
        direction: "in",
        amount: inv.total,
        label: inv.recipientName,
        detail: `Factura · ${event.title}`,
        overdue: daysUntil(inv.dueDate, now) < 0,
        href,
      })
      if (daysUntil(inv.dueDate, now) < 0) {
        attention.push({
          id: `inv-${inv.id}`,
          kind: "invoice-overdue",
          title: `${inv.recipientName} · ${event.title}`,
          detail: "Factura emitida vencida sin cobrar",
          href,
        })
      }
    }

    for (const s of supplier) {
      if (s.status === "PAID") continue
      payable += s.amount + s.taxAmount
      const days = daysUntil(s.dueDate, now)
      cashFlow.push({
        id: `cf-sup-${s.id}`,
        date: s.dueDate,
        direction: "out",
        amount: s.amount + s.taxAmount,
        label: s.supplierName,
        detail: `Proveedor · ${event.title}`,
        overdue: days < 0,
        href,
      })
      const title = `${s.supplierName} · ${event.title}`
      if (s.status === "PENDING_REVIEW") {
        attention.push({ id: `rev-${s.id}`, kind: "supplier-review", title, detail: "Factura de proveedor pendiente de validar", href })
      } else if (s.status === "DISPUTED") {
        attention.push({ id: `dis-${s.id}`, kind: "supplier-disputed", title, detail: "Factura en disputa", href })
      }
      if (s.deviationExceedsThreshold) {
        attention.push({
          id: `dev-${s.id}`,
          kind: "supplier-deviation",
          title,
          detail: `Desviación sobre presupuesto${s.deviationPercentage != null ? ` (${s.deviationPercentage.toFixed(0)}%)` : ""}`,
          href,
        })
      }
      if (days < 0) {
        attention.push({ id: `ovd-${s.id}`, kind: "supplier-overdue", title, detail: `Vencida hace ${-days} d`, href })
      } else if (days <= DUE_SOON_DAYS) {
        attention.push({ id: `soon-${s.id}`, kind: "supplier-due-soon", title, detail: days === 0 ? "Vence hoy" : `Vence en ${days} d`, href })
      }
    }
  }

  for (const { i, ref, party } of installments) {
    if (i.status !== "PENDING") continue
    cashFlow.push({
      id: `cf-ins-${i.id}`,
      date: i.dueDate,
      direction: "out",
      amount: i.amount,
      label: party ?? ref,
      detail: `${i.description ?? "Plazo de contrato"} · ${ref}`,
      overdue: daysUntil(i.dueDate, now) < 0,
      href: `/promoter/contracts/${i.linkedContractId}`,
    })
  }
  cashFlow.sort((a, b) => +new Date(a.date) - +new Date(b.date))

  for (const st of settlements) {
    if (st.status === "DRAFT" || st.status === "APPROVED") {
      attention.push({
        id: `set-${st.id}`,
        kind: "settlement-pending",
        title: "Liquidación de artista",
        detail: st.status === "DRAFT" ? "Borrador sin aprobar" : "Aprobada, pendiente de pago",
        href: "/promoter/finance/settlements",
      })
    }
  }

  return {
    rows,
    cashFlow,
    attention,
    netProfit,
    totalCosts,
    margin: grossWithPlan > 0 ? netProfit / grossWithPlan : null,
    receivable,
    payable,
    eventsWithPlan,
    eventsAnalyzed: events.length,
    truncated: candidates.length > events.length,
  }
}
