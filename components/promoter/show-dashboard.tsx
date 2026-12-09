"use client"

import { useEffect, useMemo, useState } from "react"
import {
  getEventPlan,
  getEventPnl,
  getEventSupplierInvoices,
  type CostLine,
  type EventPnlResponse,
  type SupplierInvoiceResponse,
} from "@/lib/api/finance"
import { getEventSalesTimeline, type EventSalesTimeline } from "@/lib/api/events"
import type { ShowResponse } from "@/lib/api/shows"
import { LiveAccessPanel } from "@/components/promoter/live-access-panel"
import { SalesChart } from "@/components/promoter/sales-chart"
import { EDITORIAL_CARD, SectionHeading, SkeletonBlock } from "@/components/ui/editorial"

const LABEL = "font-mono text-[11px] font-bold uppercase tracking-widest text-black/65"

function useMoney(currency: string) {
  return useMemo(() => {
    const f = new Intl.NumberFormat("es-ES", { style: "currency", currency, maximumFractionDigits: 0 })
    return (n: number) => f.format(n)
  }, [currency])
}

/** Barra horizontal de progreso: `value` sobre `max`, marca opcional (p. ej. punto de equilibrio). */
function Bar({ value, max, mark, accent = false }: { value: number; max: number; mark?: number; accent?: boolean }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  const markPct = mark != null && max > 0 ? Math.min(100, Math.max(0, (mark / max) * 100)) : null
  return (
    <div className="relative h-3 w-full border border-black bg-white">
      <div className={`h-full ${accent ? "bg-[#FF3B00]" : "bg-black"}`} style={{ width: `${pct}%` }} />
      {markPct != null && <div className="absolute -top-1 -bottom-1 w-0.5 bg-[#FF3B00]" style={{ left: `${markPct}%` }} />}
    </div>
  )
}

function Kpi({ label, value, sub, children }: { label: string; value: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="bg-white p-4 md:p-5">
      <p className={LABEL}>{label}</p>
      <p className="mt-2 font-sans text-2xl font-black leading-none tracking-tight md:text-3xl">{value}</p>
      {sub && <p className="mt-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">{sub}</p>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  )
}

export function ShowDashboard({ show }: { show: ShowResponse }) {
  const eventId = show.linkedMarketplaceEventId
  const [pnl, setPnl] = useState<EventPnlResponse | null>(null)
  const [lines, setLines] = useState<CostLine[]>([])
  const [invoices, setInvoices] = useState<SupplierInvoiceResponse[]>([])
  const [timeline, setTimeline] = useState<EventSalesTimeline | null>(null)
  const [loading, setLoading] = useState(!!eventId)

  useEffect(() => {
    if (!eventId) return
    let cancelled = false
    Promise.all([
      getEventPnl(eventId).catch(() => null),
      getEventPlan(eventId).then((p) => p.costLines).catch(() => [] as CostLine[]),
      getEventSupplierInvoices(eventId).catch(() => [] as SupplierInvoiceResponse[]),
      getEventSalesTimeline(eventId).catch(() => null),
    ]).then(([p, l, i, t]) => {
      if (cancelled) return
      setPnl(p)
      setLines(l)
      setInvoices(i)
      setTimeline(t)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [eventId])

  const sim = show.financialSimulation
  const currency = pnl?.currency ?? sim?.currency ?? "EUR"
  const money = useMoney(currency)
  const capacity = show.venueBooking?.confirmedCapacity ?? 0

  const k = useMemo(() => {
    const sold = pnl?.ticketsSold ?? 0
    const gross = pnl?.grossRevenue ?? 0
    const price = sold > 0 ? gross / sold : (sim?.avgTicketPrice ?? 0)

    // Costes: si hay P&L real (plan + ventas) se usa; si no, el simulador del show.
    const simFixed = sim?.costLineItems.filter((c) => c.nature === "FIXED").reduce((s, c) => s + c.amount, 0) ?? 0
    const simVarPer = sim?.costLineItems.filter((c) => c.nature === "VARIABLE_PER_ATTENDEE").reduce((s, c) => s + c.amount, 0) ?? 0
    const fixed = pnl && pnl.totalFixedCosts > 0 ? pnl.totalFixedCosts : simFixed
    const varPer = pnl && sold > 0 ? pnl.totalVariableCosts / sold : simVarPer

    const margin = price - varPer
    const breakEven = margin > 0 && fixed > 0 ? Math.ceil(fixed / margin) : null
    const fullProfit = capacity > 0 && margin > 0 ? capacity * margin - fixed : null

    return { sold, gross, price, fixed, margin, breakEven, fullProfit }
  }, [pnl, sim, capacity])

  const spent = useMemo(() => {
    const byLine = new Map<string, number>()
    for (const inv of invoices) byLine.set(inv.linkedCostLineId, (byLine.get(inv.linkedCostLineId) ?? 0) + inv.amount)
    return byLine
  }, [invoices])
  const totalSpent = invoices.reduce((s, i) => s + i.amount, 0)
  const disputed = invoices.filter((i) => i.deviationExceedsThreshold || i.status === "DISPUTED").length

  if (loading) return <SkeletonBlock className="mb-6 h-48" />

  const hasAnyData = !!pnl || !!sim
  if (!hasAnyData && capacity === 0) return null

  const occupancyPct = capacity > 0 ? (k.sold / capacity) * 100 : 0
  const missing = k.breakEven != null ? Math.max(0, k.breakEven - k.sold) : null
  const net = pnl?.netProfit ?? null

  const budgetedLines = lines.filter((l) => l.budgetedAmount != null && l.budgetedAmount > 0)
  const totalBudget = budgetedLines.reduce((s, l) => s + (l.budgetedAmount ?? 0), 0)

  // Cascada: ingresos → costes variables → costes fijos → resultado
  const waterfall = pnl
    ? [
        { label: "Ingresos brutos", value: pnl.grossRevenue, sign: "+" as const },
        { label: "Costes variables", value: pnl.totalVariableCosts, sign: "-" as const },
        { label: "Costes fijos", value: pnl.totalFixedCosts, sign: "-" as const },
      ]
    : []
  const wfMax = Math.max(1, ...waterfall.map((w) => w.value))

  return (
    <section className="mb-6">
      {show.status === "EN_EJECUCION" && eventId && <LiveAccessPanel eventId={eventId} />}
      <SectionHeading index="01" title="Resumen" note={eventId ? "Datos de venta y finanzas del evento" : "Aún sin ficha de venta: datos del simulador"} compact />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-px border border-black bg-black lg:grid-cols-4">
        <Kpi
          label="Ocupación"
          value={capacity > 0 ? `${Math.round(occupancyPct)}%` : "—"}
          sub={capacity > 0 ? `${k.sold.toLocaleString("es-ES")} / ${capacity.toLocaleString("es-ES")} entradas` : "Sin aforo"}
        >
          {capacity > 0 && <Bar value={k.sold} max={capacity} mark={k.breakEven ?? undefined} />}
        </Kpi>
        <Kpi
          label="Recaudación"
          value={money(k.gross)}
          sub={k.sold > 0 ? `Precio medio ${money(k.price)}` : k.price > 0 ? `Precio previsto ${money(k.price)}` : "Sin ventas todavía"}
        />
        <Kpi
          label={net != null && k.sold > 0 ? "Resultado actual" : "Resultado a aforo completo"}
          value={net != null && k.sold > 0 ? money(net) : k.fullProfit != null ? money(k.fullProfit) : "—"}
          sub={
            (net != null && k.sold > 0 ? net : k.fullProfit) == null
              ? "Falta presupuesto o precio"
              : (net != null && k.sold > 0 ? net : k.fullProfit!) >= 0
                ? "En beneficio"
                : "En pérdida"
          }
        />
        <Kpi
          label="Punto de equilibrio"
          value={k.breakEven != null ? `${k.breakEven.toLocaleString("es-ES")} entradas` : "—"}
          sub={
            k.breakEven == null
              ? "Falta presupuesto o precio"
              : missing === 0
                ? "Gastos cubiertos"
                : `Te faltan ${missing!.toLocaleString("es-ES")}`
          }
        />
      </div>

      {timeline && (
        <div className="mt-6">
          <SalesChart timeline={timeline} breakEven={k.breakEven} fallbackEventDate={show.scheduledDate} />
        </div>
      )}

      {/* Panel financiero */}
      {(pnl || budgetedLines.length > 0) && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {pnl && (
            <div className={`${EDITORIAL_CARD} p-5`}>
              <p className={LABEL}>// De ingresos a resultado</p>
              <div className="mt-4 space-y-3">
                {waterfall.map((w) => (
                  <div key={w.label}>
                    <div className="mb-1 flex items-baseline justify-between font-mono text-[11px] font-bold uppercase tracking-widest">
                      <span>{w.label}</span>
                      <span>{w.sign === "-" ? "−" : ""}{money(w.value)}</span>
                    </div>
                    <Bar value={w.value} max={wfMax} accent={w.sign === "-"} />
                  </div>
                ))}
                <div className="flex items-baseline justify-between border-t-2 border-black pt-3">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-widest">Resultado</span>
                  <span className={`font-sans text-xl font-black ${pnl.netProfit < 0 ? "text-[#FF3B00]" : ""}`}>{money(pnl.netProfit)}</span>
                </div>
              </div>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-black/60">
                Calculado con el presupuesto y las entradas vendidas hasta hoy.
              </p>
            </div>
          )}

          {budgetedLines.length > 0 && (
            <div className={`${EDITORIAL_CARD} p-5`}>
              <div className="flex items-baseline justify-between">
                <p className={LABEL}>// Gasto facturado vs presupuesto</p>
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest">
                  {money(totalSpent)} / {money(totalBudget)}
                </p>
              </div>
              <div className="mt-4 space-y-3">
                {budgetedLines.map((l) => {
                  const real = spent.get(l.id) ?? 0
                  const budget = l.budgetedAmount ?? 0
                  const over = real > budget
                  return (
                    <div key={l.id}>
                      <div className="mb-1 flex items-baseline justify-between gap-3 font-mono text-[11px] font-bold uppercase tracking-widest">
                        <span className="truncate">{l.description}</span>
                        <span className={over ? "text-[#FF3B00]" : ""}>
                          {money(real)} / {money(budget)}
                        </span>
                      </div>
                      <Bar value={real} max={Math.max(budget, real)} mark={over ? budget : undefined} accent={over} />
                    </div>
                  )
                })}
              </div>
              {disputed > 0 && (
                <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00]">
                  [ ! ] {disputed} {disputed === 1 ? "factura con desviación o en disputa" : "facturas con desviación o en disputa"}
                </p>
              )}
              {invoices.length === 0 && (
                <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-black/60">
                  Aún no hay facturas de proveedor registradas.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
