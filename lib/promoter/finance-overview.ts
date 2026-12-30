import { ApiError } from "@/lib/api/client"
import { getContracts } from "@/lib/api/contract"
import { getContractInstallments, getEventInvoices, getEventPnl, getSettlements } from "@/lib/api/finance"
import type {
  EventPnlResponse,
  InvoiceResponse,
  PaymentInstallmentResponse,
  SettlementResponse,
} from "@/lib/api/types/finance"
import { getExpensesSummary } from "@/lib/api/expense"
import type { ProductionExpenses } from "@/lib/api/types/expense"
import type { PromoterEvent } from "@/lib/api/types/promoter"

// No existe un endpoint agregado de finanzas: se compone en cliente con una
// petición por evento. Se limita a los más recientes para acotar el fan-out.
const MAX_EVENTS = 30
const MAX_CONTRACTS = 30
const DUE_SOON_DAYS = 7
const BREAK_EVEN_ALERT_DAYS = 14

export type EventHealth = "profit" | "risk" | "loss" | "no-plan"

export interface EventFinanceRow {
  event: PromoterEvent
  /** Gastos de su producción, o la página del evento si no tiene una. */
  href: string
  pnl: EventPnlResponse | null
  totalCosts: number | null
  margin: number | null // 0–1 sobre los ingresos, sin IVA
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
  | "expenses-review"
  | "expenses-missing"
  | "payment-overdue"
  | "payment-due-soon"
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

export interface ProfitSummary {
  netProfit: number
  totalCosts: number
  income: number
  events: number
}

export interface FinanceOverview {
  rows: EventFinanceRow[]
  cashFlow: CashFlowEntry[]
  attention: AttentionItem[]
  /** Lo ya celebrado, cerrado o cancelado: dinero que ya no cambia por vender más. */
  earned: ProfitSummary
  /** Lo que está por celebrar, con lo vendido hasta hoy. */
  upcoming: ProfitSummary
  receivable: number
  payable: number
  eventsWithPlan: number
  eventsAnalyzed: number
  truncated: boolean
}

function daysUntil(iso: string, now: number): number {
  return Math.floor((+new Date(iso) - now) / 86_400_000)
}

// Entradas necesarias para cubrir costes: costes fijos que no pagan ya los patrocinios /
// margen de contribución por entrada (ingreso medio − coste variable medio), todo sin IVA.
// Sin ventas se usa el precio del evento y se asume coste variable 0. Un concierto
// cancelado o ya cerrado no tiene nada que cubrir.
function breakEvenOf(
  event: PromoterEvent,
  pnl: EventPnlResponse | null,
  now: number,
): BreakEven | null {
  if (!pnl || pnl.closed || event.status === "CANCELLED") return null
  const sold = pnl.ticketsSold || event.ticketsSold
  const revenuePerTicket = sold > 0 && pnl.netRevenue > 0 ? pnl.netRevenue / sold : event.price / (1 + pnl.ticketVatRate / 100)
  const variablePerTicket = sold > 0 ? pnl.totalVariableCosts / sold : 0
  const contribution = revenuePerTicket - variablePerTicket
  if (contribution <= 0) return null
  const breakEvenTickets = Math.max(0, Math.ceil((pnl.totalFixedCosts - pnl.invoicedIncome) / contribution))
  return {
    breakEvenTickets,
    missingTickets: Math.max(0, breakEvenTickets - sold),
    covered: sold >= breakEvenTickets,
    upcoming: +new Date(event.eventDate) >= now,
  }
}

/** Ya no va a entrar más dinero de entradas. */
function isOver(event: PromoterEvent, pnl: EventPnlResponse, now: number): boolean {
  return pnl.closed || event.status === "CANCELLED" || event.status === "FINISHED" || +new Date(event.eventDate) <= now
}

function marginOf(pnl: EventPnlResponse): number | null {
  return pnl.totalIncome > 0 ? pnl.netProfit / pnl.totalIncome : null
}

function healthOf(pnl: EventPnlResponse | null): EventHealth {
  if (!pnl) return "no-plan"
  if (pnl.netProfit < 0) return "loss"
  return (marginOf(pnl) ?? 0) < 0.1 ? "risk" : "profit"
}

export async function loadFinanceOverview(
  allEvents: PromoterEvent[],
): Promise<FinanceOverview> {
  const now = Date.now()
  const candidates = allEvents
    .filter((e) => e.status !== "DRAFT")
    .sort((a, b) => +new Date(b.eventDate) - +new Date(a.eventDate))
  const events = candidates.slice(0, MAX_EVENTS)

  const [perEvent, settlements, installments, productions] = await Promise.all([
    Promise.all(
      events.map(async (event) => {
        const [pnl, invoices] = await Promise.all([
          getEventPnl(event.id).catch((e: unknown) => {
            if (e instanceof ApiError && e.status === 404) return null
            return null
          }),
          getEventInvoices(event.id).catch((): InvoiceResponse[] => []),
        ])
        return { event, pnl, invoices }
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
    getExpensesSummary().catch((): ProductionExpenses[] => []),
  ])
  const showByEvent = new Map(productions.filter((p) => p.production.eventId).map((p) => [p.production.eventId, p.production.id]))
  const hrefOf = (eventId: string) => {
    const showId = showByEvent.get(eventId)
    return showId ? `/promoter/shows/${showId}?tab=gastos` : `/promoter/finance/${eventId}`
  }

  const rows: EventFinanceRow[] = []
  const attention: AttentionItem[] = []
  const cashFlow: CashFlowEntry[] = []
  const earned: ProfitSummary = { netProfit: 0, totalCosts: 0, income: 0, events: 0 }
  const upcoming: ProfitSummary = { ...earned }
  let receivable = 0
  let payable = 0
  let eventsWithPlan = 0

  for (const { event, pnl, invoices } of perEvent) {
    const href = hrefOf(event.id)
    const costs = pnl ? pnl.totalFixedCosts + pnl.totalVariableCosts : null
    // Un cancelado solo sale si costó dinero o hay facturas que mirar.
    const cancelled = event.status === "CANCELLED"
    const counts = !cancelled || !!costs || !!pnl?.totalIncome
    const be = breakEvenOf(event, pnl, now)
    if (counts) rows.push({
      event,
      href,
      pnl,
      totalCosts: costs,
      margin: pnl && marginOf(pnl),
      health: healthOf(pnl),
      breakEven: be,
    })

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

    if (pnl && counts) {
      eventsWithPlan++
      const summary = isOver(event, pnl, now) ? earned : upcoming
      summary.netProfit += pnl.netProfit
      summary.totalCosts += costs ?? 0
      summary.income += pnl.totalIncome
      summary.events++
    } else if (!cancelled && event.ticketsSold > 0) {
      attention.push({
        id: `no-plan-${event.id}`,
        kind: "no-plan",
        title: event.title,
        detail: "Vende entradas pero no tiene gastos apuntados",
        href,
      })
    }

    for (const inv of invoices) {
      if (inv.status !== "ISSUED") continue
      // Una rectificativa pendiente es dinero cobrado que hay que devolver.
      const refund = inv.rectification !== null
      if (refund) payable -= inv.total
      else receivable += inv.total
      const recipient = inv.recipient.name ?? inv.invoiceNumber
      if (!inv.dueDate) continue
      cashFlow.push({
        id: `cf-inv-${inv.id}`,
        date: inv.dueDate,
        direction: refund ? "out" : "in",
        amount: Math.abs(inv.total),
        label: recipient,
        detail: `${refund ? "Devolución" : "Factura"} ${inv.invoiceNumber} · ${event.title}`,
        overdue: daysUntil(inv.dueDate, now) < 0,
        href,
      })
      if (daysUntil(inv.dueDate, now) < 0) {
        attention.push({
          id: `inv-${inv.id}`,
          kind: "invoice-overdue",
          title: `${recipient} · ${event.title}`,
          detail: refund ? "Factura rectificada pendiente de devolver" : "Factura emitida vencida sin cobrar",
          href,
        })
      }
    }
  }

  // Gastos de todas las producciones, tengan o no evento público.
  const contractsInRegister = new Set<string>()
  for (const { production, totals, open } of productions) {
    const href = `/promoter/shows/${production.id}?tab=gastos`
    payable += totals.pending
    const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
    if (totals.toReview > 0) {
      attention.push({ id: `rev-${production.id}`, kind: "expenses-review", title: production.name, detail: count(totals.toReview, "gasto por revisar", "gastos por revisar"), href })
    }
    // Antes del concierto es normal que falten facturas; solo avisa cuando ya bloquean el cierre.
    if (totals.missing > 0 && production.status === "FINALIZADO") {
      attention.push({ id: `mis-${production.id}`, kind: "expenses-missing", title: production.name, detail: count(totals.missing, "gasto sin factura", "gastos sin factura"), href })
    }
    for (const e of open) {
      if (e.fromContract) contractsInRegister.add(e.id)
      if (!e.nextPayment || !e.dueDate) continue
      const days = daysUntil(e.dueDate, now)
      cashFlow.push({
        id: `cf-exp-${e.id}`,
        date: e.dueDate,
        direction: "out",
        amount: e.nextPayment.amount,
        label: e.beneficiary,
        detail: production.name,
        overdue: e.overdue,
        href,
      })
      const title = `${e.beneficiary} · ${production.name}`
      if (e.overdue) {
        attention.push({ id: `ovd-${e.id}`, kind: "payment-overdue", title, detail: `Pago vencido hace ${Math.max(1, -days - 1)} d`, href })
      } else if (days <= DUE_SOON_DAYS) {
        attention.push({ id: `soon-${e.id}`, kind: "payment-due-soon", title, detail: days < 0 ? "Vence hoy" : `Vence en ${days + 1} d`, href })
      }
    }
  }

  for (const { i, ref, party } of installments) {
    // Los artistas de una producción ya salen en sus gastos, con impuestos.
    if (i.status !== "PENDING" || contractsInRegister.has(i.linkedContractId ?? "")) continue
    payable += i.amount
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
    if (contractsInRegister.has(st.linkedContractId)) continue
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
    earned,
    upcoming,
    receivable,
    payable,
    eventsWithPlan,
    eventsAnalyzed: rows.length,
    truncated: candidates.length > events.length,
  }
}
