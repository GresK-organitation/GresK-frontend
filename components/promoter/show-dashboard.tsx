"use client"

import { useEffect, useMemo, useState } from "react"
import { getEventPnl } from "@/lib/api/finance"
import type { EventPnlResponse } from "@/lib/api/types/finance"
import { getEventSalesTimeline } from "@/lib/api/event"
import type { EventSalesTimeline } from "@/lib/api/types/event"
import type { ShowResponse } from "@/lib/api/types/show"
import type { ExpenseRegister } from "@/lib/api/types/expense"
import { incomeDetail } from "@/components/promoter/finance/pnl-section"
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

export function ShowDashboard({ show, register }: { show: ShowResponse; register: ExpenseRegister | null }) {
  const eventId = show.linkedMarketplaceEventId
  const [pnl, setPnl] = useState<EventPnlResponse | null>(null)
  const [timeline, setTimeline] = useState<EventSalesTimeline | null>(null)
  const [loading, setLoading] = useState(!!eventId)

  useEffect(() => {
    if (!eventId) return
    let cancelled = false
    Promise.all([
      getEventPnl(eventId).catch(() => null),
      getEventSalesTimeline(eventId).catch(() => null),
    ]).then(([p, t]) => {
      if (cancelled) return
      setPnl(p)
      setTimeline(t)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
    // El resultado sale de los gastos: se recalcula cuando cambian.
  }, [eventId, register])

  const sim = show.financialSimulation
  const currency = pnl?.currency ?? sim?.currency ?? "EUR"
  const money = useMoney(currency)
  const capacity = show.venueBooking?.confirmedCapacity ?? 0

  const k = useMemo(() => {
    const sold = pnl?.ticketsSold ?? 0
    const gross = pnl?.grossRevenue ?? 0
    // Sin IVA: es lo que de verdad ayuda a cubrir los gastos.
    const price = sold > 0 ? (pnl?.netRevenue ?? 0) / sold : (sim?.avgTicketPrice ?? 0) / (1 + (pnl?.ticketVatRate ?? 0) / 100)
    const paidPrice = sold > 0 ? gross / sold : (sim?.avgTicketPrice ?? 0)

    // Costes: si hay P&L real (plan + ventas) se usa; si no, el simulador del show.
    const simFixed = sim?.costLineItems.filter((c) => c.nature === "FIXED").reduce((s, c) => s + c.amount, 0) ?? 0
    const simVarPer = sim?.costLineItems.filter((c) => c.nature === "VARIABLE_PER_ATTENDEE").reduce((s, c) => s + c.amount, 0) ?? 0
    const fixed = pnl && pnl.totalFixedCosts > 0 ? pnl.totalFixedCosts : simFixed
    const varPer = pnl && sold > 0 ? pnl.totalVariableCosts / sold : simVarPer

    const margin = price - varPer
    const toCover = fixed - (pnl?.invoicedIncome ?? 0)
    const breakEven = margin > 0 && fixed > 0 ? Math.max(0, Math.ceil(toCover / margin)) : null
    const fullProfit = capacity > 0 && margin > 0 ? capacity * margin - toCover : null

    return { sold, gross, paidPrice, breakEven, fullProfit }
  }, [pnl, sim, capacity])

  if (loading) return <SkeletonBlock className="mb-6 h-48" />

  const hasAnyData = !!pnl || !!sim
  if (!hasAnyData && capacity === 0) return null

  const occupancyPct = capacity > 0 ? (k.sold / capacity) * 100 : 0
  const missing = k.breakEven != null ? Math.max(0, k.breakEven - k.sold) : null
  const net = pnl?.netProfit ?? null

  const budgeted = (register?.expenses ?? []).filter((e) => e.budget != null && e.budget > 0)
  const totalBudget = budgeted.reduce((s, e) => s + (e.budget ?? 0), 0)
  const totalSpent = budgeted.reduce((s, e) => s + (e.actual ?? 0), 0)

  // Cascada: ingresos → costes variables → costes fijos → resultado
  const waterfall = pnl
    ? [
        { label: "Ingresos, sin IVA", value: pnl.totalIncome, sign: "+" as const },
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
          sub={k.sold > 0 ? `Con IVA · precio medio ${money(k.paidPrice)}` : k.paidPrice > 0 ? `Precio previsto ${money(k.paidPrice)}` : "Sin ventas todavía"}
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
      {(pnl || budgeted.length > 0) && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {pnl && (
            <div className={`${EDITORIAL_CARD} p-5`}>
              <p className={LABEL}>{"// De ingresos a resultado"}</p>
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
                  <span className={`font-sans text-xl font-black ${pnl.netProfit < 0 ? "text-[#c42e00]" : ""}`}>{money(pnl.netProfit)}</span>
                </div>
              </div>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-black/60">
                {pnl.closed
                  ? "Las cifras con las que cerraste la producción."
                  : `${incomeDetail(pnl)}. Los gastos, el importe real o, si falta la factura, el previsto.`}
              </p>
            </div>
          )}

          {budgeted.length > 0 && (
            <div className={`${EDITORIAL_CARD} p-5`}>
              <div className="flex items-baseline justify-between">
                <p className={LABEL}>{"// Gasto facturado vs presupuesto"}</p>
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest">
                  {money(totalSpent)} / {money(totalBudget)}
                </p>
              </div>
              <div className="mt-4 space-y-3">
                {budgeted.map((e) => {
                  const real = e.actual ?? 0
                  const budget = e.budget ?? 0
                  const over = real > budget
                  return (
                    <div key={e.id}>
                      <div className="mb-1 flex items-baseline justify-between gap-3 font-mono text-[11px] font-bold uppercase tracking-widest">
                        <span className="truncate">{e.beneficiary}</span>
                        <span className={over ? "text-[#c42e00]" : ""}>
                          {money(real)} / {money(budget)}
                        </span>
                      </div>
                      <Bar value={real} max={Math.max(budget, real)} mark={over ? budget : undefined} accent={over} />
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
