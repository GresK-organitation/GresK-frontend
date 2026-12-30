import { beforeEach, describe, expect, test, vi } from "vitest"
import { getContracts } from "@/lib/api/contract"
import { getExpensesSummary } from "@/lib/api/expense"
import { getContractInstallments, getEventInvoices, getEventPnl, getSettlements } from "@/lib/api/finance"
import type { PromoterEvent } from "@/lib/api/types/promoter"
import { loadFinanceOverview } from "./finance-overview"

vi.mock("@/lib/api/contract")
vi.mock("@/lib/api/expense")
vi.mock("@/lib/api/finance")

const NOW = Date.parse("2027-03-01T12:00:00Z")
const inDays = (n: number) => new Date(NOW + n * 86_400_000).toISOString()

const event = (extra: Partial<PromoterEvent> = {}) =>
  ({ id: "e", title: "Noche", eventDate: inDays(5), status: "PUBLISHED", ticketsSold: 50, price: 20, ...extra }) as PromoterEvent
/** 1.100 € de taquilla con el 10 % de IVA. */
const pnl = (extra = {}) => ({
  ticketsSold: 50, grossRevenue: 1100, ticketVatRate: 10, netRevenue: 1000, invoicedIncome: 0, totalIncome: 1000,
  totalFixedCosts: 1200, totalVariableCosts: 100, netProfit: -300, closed: false, ...extra,
})
const invoice = (extra = {}) => ({ id: "f", invoiceNumber: "INV-1", status: "ISSUED", total: 121, dueDate: inDays(10), rectification: null, recipient: { name: "Marca" }, ...extra })
const production = (extra = {}, totals = {}, open: object[] = []) => ({
  production: { id: "s", name: "Noche", eventId: "e", status: "EN_VENTA", ...extra }, totals: { pending: 0, toReview: 0, missing: 0, ...totals }, open,
})

const mocked = <T extends (...args: never[]) => unknown>(fn: T) => vi.mocked(fn) as unknown as ReturnType<typeof vi.fn>
const details = (o: Awaited<ReturnType<typeof loadFinanceOverview>>) => o.attention.map((a) => `${a.kind}: ${a.detail}`)

beforeEach(() => {
  vi.setSystemTime(NOW)
  mocked(getEventPnl).mockResolvedValue(null)
  mocked(getEventInvoices).mockResolvedValue([])
  mocked(getSettlements).mockResolvedValue([])
  mocked(getContracts).mockResolvedValue([])
  mocked(getContractInstallments).mockResolvedValue([])
  mocked(getExpensesSummary).mockResolvedValue([])
  return () => vi.useRealTimers()
})

test("sin eventos ni gastos sale vacío, no con errores", async () => {
  expect(await loadFinanceOverview([])).toMatchObject({ rows: [], attention: [], cashFlow: [], earned: { events: 0 }, upcoming: { events: 0 }, eventsAnalyzed: 0, truncated: false })
})

test("si falla una parte se enseña el resto", async () => {
  for (const fn of [getEventPnl, getEventInvoices, getSettlements, getContracts, getExpensesSummary]) mocked(fn).mockRejectedValue(new Error("503"))
  const overview = await loadFinanceOverview([event()])
  expect(overview.rows).toMatchObject([{ health: "no-plan", pnl: null, href: "/promoter/finance/e" }])
  expect(details(overview)).toEqual(["no-plan: Vende entradas pero no tiene gastos apuntados"])
})

test("los borradores no cuentan, ni los cancelados sin gastos, y se analizan los 30 más recientes", async () => {
  const many = Array.from({ length: 31 }, (_, i) => event({ id: `e${i}`, ticketsSold: 0, eventDate: inDays(-i) }))
  const overview = await loadFinanceOverview([event({ status: "DRAFT" }), ...many])
  expect([overview.eventsAnalyzed, overview.truncated, overview.rows[0].event.id]).toEqual([30, true, "e0"])
  expect(await loadFinanceOverview([event({ status: "CANCELLED" })])).toMatchObject({ rows: [], attention: [], eventsAnalyzed: 0 })
})

describe("rentabilidad", () => {
  test("cuántas entradas faltan para cubrir costes", async () => {
    mocked(getEventPnl).mockResolvedValue(pnl())
    const overview = await loadFinanceOverview([event()])
    // 1.200 € fijos / (20 € de ingreso − 2 € variables) = 67 entradas
    expect(overview.rows[0]).toMatchObject({ health: "loss", totalCosts: 1300, margin: -0.3, breakEven: { breakEvenTickets: 67, missingTickets: 17, covered: false } })
    expect(details(overview)).toEqual(["break-even: Faltan 17 entradas para cubrir costes · evento en 5 d"])
    expect(overview).toMatchObject({ upcoming: { netProfit: -300, totalCosts: 1300, income: 1000, events: 1 }, earned: { events: 0 }, eventsWithPlan: 1 })
  })

  test("sin ventas se usa el precio del evento, y si cada entrada pierde dinero no hay equilibrio", async () => {
    mocked(getEventPnl).mockResolvedValue(pnl({ ticketsSold: 0, grossRevenue: 0, netRevenue: 0, totalVariableCosts: 0 }))
    // 22 € con IVA son 20 € sin él.
    expect((await loadFinanceOverview([event({ ticketsSold: 0, price: 22 })])).rows[0].breakEven?.breakEvenTickets).toBe(60)
    mocked(getEventPnl).mockResolvedValue(pnl({ totalVariableCosts: 2000 }))
    expect((await loadFinanceOverview([event()])).rows[0].breakEven).toBeNull()
  })

  test("lo facturado a patrocinadores también cubre costes", async () => {
    mocked(getEventPnl).mockResolvedValue(pnl({ invoicedIncome: 1200, totalIncome: 2200, netProfit: 900 }))
    expect((await loadFinanceOverview([event()])).rows[0].breakEven).toMatchObject({ breakEvenTickets: 0, covered: true })
  })

  test("lo ya ganado va aparte de lo que está por celebrar", async () => {
    const results: Record<string, object> = {
      pasado: pnl({ netProfit: 500 }),
      cancelado: pnl({ totalIncome: 0, netRevenue: 0, totalFixedCosts: 150, totalVariableCosts: 0, netProfit: -150 }),
      cerrado: pnl({ netProfit: 40, closed: true }),
      futuro: pnl({ netProfit: 70 }),
    }
    mocked(getEventPnl).mockImplementation(async (id: string) => results[id])
    const overview = await loadFinanceOverview([
      event({ id: "pasado", eventDate: inDays(-1) }), event({ id: "cancelado", status: "CANCELLED" }), event({ id: "cerrado" }), event({ id: "futuro" }),
    ])
    expect(overview.earned).toEqual({ netProfit: 390, totalCosts: 2750, income: 2000, events: 3 })
    expect(overview.upcoming).toMatchObject({ netProfit: 70, events: 1 })
    expect(overview.rows.find((r) => r.event.id === "cancelado")).toMatchObject({ health: "loss", breakEven: null })
    expect(overview.rows.find((r) => r.event.id === "cerrado")?.breakEven).toBeNull()
  })

  test("un margen por debajo del 10 % es un riesgo", async () => {
    mocked(getEventPnl).mockResolvedValue(pnl({ netProfit: 90 }))
    expect((await loadFinanceOverview([event()])).rows[0].health).toBe("risk")
    mocked(getEventPnl).mockResolvedValue(pnl({ netProfit: 100 }))
    expect((await loadFinanceOverview([event()])).rows[0].health).toBe("profit")
  })
})

test("facturas: lo emitido se cobra, una rectificativa se devuelve y lo vencido avisa", async () => {
  mocked(getEventInvoices).mockResolvedValue([
    invoice(),
    invoice({ id: "tarde", total: 50, dueDate: inDays(-3), recipient: { name: null } }),
    invoice({ id: "rect", total: -30, dueDate: inDays(-1), rectification: {} }),
    invoice({ id: "sin-fecha", total: 10, dueDate: null }),
    invoice({ id: "pagada", status: "PAID" }),
  ])
  const overview = await loadFinanceOverview([event({ ticketsSold: 0 })])
  expect(overview).toMatchObject({ receivable: 181, payable: 30 })
  expect(overview.cashFlow.map((c) => [c.direction, c.amount, c.label, c.overdue])).toEqual([
    ["in", 50, "INV-1", true], ["out", 30, "Marca", true], ["in", 121, "Marca", false],
  ])
  expect(details(overview)).toEqual(["invoice-overdue: Factura emitida vencida sin cobrar", "invoice-overdue: Factura rectificada pendiente de devolver"])
})

test("gastos: vencidos, los que vencen pronto, por revisar y los que bloquean el cierre", async () => {
  const pay = (id: string, dueDate: string, extra = {}) => ({ id, beneficiary: id, dueDate, overdue: false, nextPayment: { amount: 100 }, fromContract: false, ...extra })
  mocked(getExpensesSummary).mockResolvedValue([
    production({ status: "FINALIZADO" }, { pending: 300, toReview: 1, missing: 2 }, [
      pay("Luces", inDays(-3), { overdue: true }), pay("Sala", inDays(2)), pay("Hoy", inDays(-0.5)), pay("Seguro", inDays(20)), pay("Sin pago", inDays(1), { nextPayment: null }),
    ]),
  ])
  const overview = await loadFinanceOverview([event({ ticketsSold: 0 })])
  expect(overview.payable).toBe(300)
  expect(overview.rows[0].href).toBe("/promoter/shows/s?tab=gastos")
  expect(overview.cashFlow.map((c) => c.label)).toEqual(["Luces", "Hoy", "Sala", "Seguro"])
  expect(details(overview)).toEqual([
    "expenses-review: 1 gasto por revisar", "expenses-missing: 2 gastos sin factura",
    "payment-overdue: Pago vencido hace 2 d", "payment-due-soon: Vence en 3 d", "payment-due-soon: Vence hoy",
  ])
})

test("un artista que ya está en los gastos de su producción no se cuenta dos veces", async () => {
  mocked(getExpensesSummary).mockResolvedValue([production({}, { pending: 500 }, [{ id: "c1", fromContract: true, nextPayment: null }])])
  mocked(getContracts).mockResolvedValue([{ id: "c1", referenceNumber: "CT-1", partyBName: "Aurora" }, { id: "c2", referenceNumber: "CT-2", partyBName: null }])
  mocked(getContractInstallments).mockImplementation(async (id: string) => [
    { id: `p-${id}`, linkedContractId: id, status: "PENDING", amount: 200, dueDate: inDays(3), description: null },
    { id: `x-${id}`, linkedContractId: id, status: "PAID", amount: 900, dueDate: inDays(3), description: null },
  ])
  mocked(getSettlements).mockResolvedValue([
    { id: "l1", linkedContractId: "c1", status: "DRAFT" }, { id: "l2", linkedContractId: "c2", status: "APPROVED" }, { id: "l3", linkedContractId: "c2", status: "PAID" },
  ])
  const overview = await loadFinanceOverview([])
  expect(overview.payable).toBe(700)
  expect(overview.cashFlow).toMatchObject([{ label: "CT-2", detail: "Plazo de contrato · CT-2", href: "/promoter/contracts/c2" }])
  expect(details(overview)).toEqual(["settlement-pending: Aprobada, pendiente de pago"])
})
