"use client"

import dynamic from "next/dynamic"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Euro, Percent, TrendingUp, Wallet, ArrowDownToLine, ArrowUpFromLine, PiggyBank, AlertTriangle } from "lucide-react"
import { getPromoterDashboard, getPromoterEvents } from "@/lib/api/promoter"
import type { PromoterDashboard, PromoterEvent } from "@/lib/api/types/promoter"
import { CashFlowCalendar } from "@/components/promoter/cash-flow-calendar"
import {
  loadFinanceOverview,
  type EventHealth,
  type FinanceOverview,
} from "@/lib/promoter/finance-overview"
import {
  EDITORIAL_BTN,
  EDITORIAL_CARD,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SectionHeading,
  SkeletonBlock,
  editorialTabClass,
} from "@/components/ui/editorial"

/** La librería de gráficos se descarga aparte: las cifras no la esperan. */
const KpiSparkline = dynamic(() => import("@/components/promoter/kpi-sparkline").then((m) => m.KpiSparkline), { ssr: false })

function formatEventDate(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleDateString("es-ES", {
      day: "numeric", month: "short", year: "numeric",
    }).toUpperCase()
  } catch {
    return isoDate
  }
}

function formatMoney(amount: number) {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(amount)
}

const BADGE = "inline-block px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest"
const HEALTH: Record<EventHealth, { label: string; cls: string }> = {
  profit: { label: "Rentable", cls: `${BADGE} border border-black bg-black text-white` },
  risk: { label: "En riesgo", cls: `${BADGE} border border-black bg-white text-black` },
  loss: { label: "Pérdidas", cls: `${BADGE} border border-[#FF3B00] bg-white text-[#FF3B00]` },
  "no-plan": { label: "Sin gastos", cls: `${BADGE} border border-black/40 bg-white text-black/60` },
}
const ATTENTION_VISIBLE = 5

export default function FinancePage() {
  const [dashboard, setDashboard] = useState<PromoterDashboard | null>(null)
  const [events, setEvents] = useState<PromoterEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState<"date" | "revenue" | "margin">("date")
  const [overview, setOverview] = useState<FinanceOverview | null>(null)
  const [overviewLoading, setOverviewLoading] = useState(true)
  const [showAllAttention, setShowAllAttention] = useState(false)

  useEffect(() => {
    Promise.all([getPromoterDashboard(), getPromoterEvents()])
      .then(([dash, evts]) => {
        setDashboard(dash)
        setEvents(evts)
        // El resumen financiero depende de los eventos; se carga aparte para no
        // bloquear el primer pintado de la página.
        loadFinanceOverview(evts)
          .then(setOverview)
          .catch(console.error)
          .finally(() => setOverviewLoading(false))
      })
      .catch((e) => { console.error(e); setOverviewLoading(false) })
      .finally(() => setLoading(false))
  }, [])

  // Series simplificadas para las mini-gráficas de tendencia (derivadas del
  // historial de eventos ya cargado — no hay endpoint de series temporales aún).
  const kpiSeries = useMemo(() => {
    const sorted = [...events].sort(
      (a, b) => +new Date(a.eventDate) - +new Date(b.eventDate),
    )
    let cumRevenue = 0
    const revenue: number[] = []
    const sellThrough: number[] = []
    for (const e of sorted) {
      cumRevenue += e.revenue
      revenue.push(cumRevenue)
      if (e.totalCapacity > 0) sellThrough.push((e.ticketsSold / e.totalCapacity) * 100)
    }
    return { revenue, sellThrough }
  }, [events])

  const rows = useMemo(() => {
    const margins = new Map(overview?.rows.map((r) => [r.event.id, r]) ?? [])
    return events
      .filter((e) => e.revenue > 0 || e.ticketsSold > 0)
      .map((event) => ({ event, fin: margins.get(event.id) ?? null }))
      .sort((a, b) => {
        if (sortBy === "revenue") return b.event.revenue - a.event.revenue
        if (sortBy === "margin") return (b.fin?.margin ?? -Infinity) - (a.fin?.margin ?? -Infinity)
        return +new Date(b.event.eventDate) - +new Date(a.event.eventDate)
      })
  }, [events, overview, sortBy])

  if (loading) {
    return (
      <PromoterPage>
        <SkeletonBlock className="mb-8 h-24" />
        <div className="grid gap-4 sm:grid-cols-3">
          <SkeletonBlock className="h-36" />
          <SkeletonBlock className="h-36" />
          <SkeletonBlock className="h-36" />
        </div>
      </PromoterPage>
    )
  }

  return (
    <PromoterPage>
        <EditorialPageTitle
          eyebrow="Panel de promotora"
          title="Finanzas"
          action={
            <Link href="/promoter/finance/settlements" className={EDITORIAL_BTN}>
              Liquidaciones
            </Link>
          }
        />
        <p className="-mt-4 mb-10 font-mono text-xs text-black/60 sm:-mt-6">
          Beneficio, cobros y pagos pendientes y rentabilidad de tus eventos.
        </p>

        {/* ── Requiere tu atención ─────────────────────────── */}
        {overviewLoading ? (
          <SkeletonBlock className="mb-10 h-28" />
        ) : overview && overview.attention.length > 0 ? (
          <section className="mb-10 border-2 border-[#FF3B00] bg-white">
            <div className="flex items-center gap-2 border-b border-[#FF3B00] px-5 py-3 text-[#FF3B00]">
              <AlertTriangle className="h-4 w-4" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest">
                Requiere tu atención · {overview.attention.length}
              </span>
            </div>
            <ul className="divide-y divide-black/10">
              {(showAllAttention ? overview.attention : overview.attention.slice(0, ATTENTION_VISIBLE)).map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 transition-colors hover:bg-black hover:text-white"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-sans text-sm font-black uppercase tracking-tight">{item.title}</span>
                      <span className="block font-mono text-[11px] uppercase tracking-widest opacity-60">{item.detail}</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-widest">RESOLVER →</span>
                  </Link>
                </li>
              ))}
            </ul>
            {overview.attention.length > ATTENTION_VISIBLE && (
              <button
                onClick={() => setShowAllAttention((v) => !v)}
                className="w-full border-t border-black/10 px-5 py-2 text-left font-mono text-[11px] font-bold uppercase tracking-widest transition-colors hover:text-[#FF3B00]"
              >
                {showAllAttention ? "Ver menos" : `Ver ${overview.attention.length - ATTENTION_VISIBLE} Más`}
              </button>
            )}
          </section>
        ) : overview ? (
          <p className="mb-10 border border-black bg-white px-5 py-3 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            {"// Todo al día · sin facturas, desviaciones ni liquidaciones pendientes"}
          </p>
        ) : null}

        {/* ── KPIs ─────────────────────────────────────────── */}
        <section className="mb-4 grid gap-4 sm:grid-cols-3">
          <div className={`p-6 ${EDITORIAL_CARD}`}>
            <div className="flex items-center gap-2 text-black/60">
              <Euro className="h-4 w-4" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest">Recaudación total</span>
            </div>
            <p className="mt-3 font-sans text-4xl font-black tracking-tight text-black">
              {(dashboard?.totalRevenue ?? 0).toLocaleString("es-ES")}€
            </p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">{dashboard?.totalEvents ?? 0} eventos</p>
            {kpiSeries.revenue.length >= 2 && (
              <div className="mt-3 min-h-10">
                <KpiSparkline data={kpiSeries.revenue} color="#000000" heightClass="h-10" />
              </div>
            )}
          </div>

          <div className={`p-6 ${EDITORIAL_CARD}`}>
            <div className="flex items-center gap-2 text-black/60">
              <PiggyBank className="h-4 w-4" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest">Beneficio neto</span>
            </div>
            {overviewLoading ? (
              <SkeletonBlock className="mt-3 h-10" />
            ) : (
              <>
                <p className={`mt-3 font-sans text-4xl font-black tracking-tight ${overview && overview.netProfit < 0 ? "text-[#FF3B00]" : "text-black"}`}>
                  {formatMoney(overview?.netProfit ?? 0)}
                </p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">
                  {overview?.eventsWithPlan ?? 0} de {overview?.eventsAnalyzed ?? 0} eventos con gastos apuntados
                </p>
              </>
            )}
          </div>

          <div className={`p-6 ${EDITORIAL_CARD}`}>
            <div className="flex items-center gap-2 text-black/60">
              <Percent className="h-4 w-4" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest">Margen</span>
            </div>
            {overviewLoading ? (
              <SkeletonBlock className="mt-3 h-10" />
            ) : (
              <>
                <p className={`mt-3 font-sans text-4xl font-black tracking-tight ${overview?.margin != null && overview.margin < 0 ? "text-[#FF3B00]" : "text-black"}`}>
                  {overview?.margin != null ? `${(overview.margin * 100).toFixed(0)}%` : "—"}
                </p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">beneficio / ingresos</p>
              </>
            )}
          </div>
        </section>

        <section className="mb-4 grid gap-4 sm:grid-cols-3">
          <div className={`p-6 ${EDITORIAL_CARD}`}>
            <div className="flex items-center gap-2 text-black/60">
              <Wallet className="h-4 w-4" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest">Costes totales</span>
            </div>
            {overviewLoading ? (
              <SkeletonBlock className="mt-3 h-10" />
            ) : (
              <p className="mt-3 font-sans text-4xl font-black tracking-tight text-black">
                {formatMoney(overview?.totalCosts ?? 0)}
              </p>
            )}
          </div>

          <div className={`p-6 ${EDITORIAL_CARD}`}>
            <div className="flex items-center gap-2 text-black/60">
              <ArrowDownToLine className="h-4 w-4" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest">Pendiente de cobro</span>
            </div>
            {overviewLoading ? (
              <SkeletonBlock className="mt-3 h-10" />
            ) : (
              <>
                <p className="mt-3 font-sans text-4xl font-black tracking-tight text-black">{formatMoney(overview?.receivable ?? 0)}</p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">facturas emitidas sin cobrar</p>
              </>
            )}
          </div>

          <div className={`p-6 ${EDITORIAL_CARD}`}>
            <div className="flex items-center gap-2 text-black/60">
              <ArrowUpFromLine className="h-4 w-4" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest">Pendiente de pago</span>
            </div>
            {overviewLoading ? (
              <SkeletonBlock className="mt-3 h-10" />
            ) : (
              <>
                <p className="mt-3 font-sans text-4xl font-black tracking-tight text-black">{formatMoney(overview?.payable ?? 0)}</p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">gastos aprobados o por revisar, con impuestos</p>
              </>
            )}
          </div>
        </section>

        <p className="mb-14 flex flex-wrap items-center gap-x-6 gap-y-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
          <span className="flex items-center gap-1.5"><TrendingUp className="h-3 w-3" />Entrada media {(dashboard?.avgTicketPrice ?? 0).toFixed(0)}€</span>
          <span>Aforo vendido {(dashboard?.sellThrough ?? 0).toFixed(0)}%</span>
          {overview?.truncated && <span>{`// Resumen de los ${overview.eventsAnalyzed} eventos más recientes`}</span>}
        </p>

        {/* ── Cobros y pagos ─────────────────────────────────── */}
        <section className="mb-14">
          <SectionHeading index="01" title="Cobros y pagos" note="Calendario de caja" />
          {overviewLoading ? (
            <SkeletonBlock className="h-48" />
          ) : (
            <CashFlowCalendar entries={overview?.cashFlow ?? []} />
          )}
        </section>

        {/* ── Rentabilidad por evento ─────────────────────────── */}
        <section>
          <SectionHeading
            index="02"
            title="Rentabilidad por evento"
            note={`${rows.length} eventos con ventas`}
          />
          <div className="mb-6 flex items-center gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
              Ordenar:
            </span>
            <button onClick={() => setSortBy("date")} className={editorialTabClass(sortBy === "date")}>
              Fecha
            </button>
            <button onClick={() => setSortBy("revenue")} className={editorialTabClass(sortBy === "revenue")}>
              Recaudación
            </button>
            <button onClick={() => setSortBy("margin")} className={editorialTabClass(sortBy === "margin")}>
              Margen
            </button>
          </div>

          {rows.length === 0 ? (
            <EmptyBlock
              title="Sin datos de recaudación todavía"
              description="Aparecerán aquí en cuanto tus eventos empiecen a vender entradas."
            />
          ) : (
            <div className={`overflow-x-auto ${EDITORIAL_CARD}`}>
              <table className="w-full min-w-[860px] text-left">
                <thead>
                  <tr className="border-b-2 border-black font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                    <th className="px-4 py-3">Evento</th>
                    <th className="px-4 py-3 text-right">Ocupación</th>
                    <th className="px-4 py-3 text-right">Ingresos</th>
                    <th className="px-4 py-3 text-right">Costes</th>
                    <th className="px-4 py-3 text-right">Margen</th>
                    <th className="px-4 py-3 text-right">Equilibrio</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {rows.map(({ event, fin }) => {
                    const fillPct = event.totalCapacity > 0 ? (event.ticketsSold / event.totalCapacity) * 100 : 0
                    const health = fin ? HEALTH[fin.health] : null
                    return (
                      <tr key={event.id} className="align-middle">
                        <td className="px-4 py-3">
                          <p className="font-sans text-sm font-black uppercase leading-tight tracking-tight text-black">{event.title}</p>
                          <p className="mt-0.5 font-mono text-[11px] uppercase tracking-widest text-black/65">
                            {formatEventDate(event.eventDate)} · {event.venue ?? event.city}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-bold text-black">
                          {Math.round(fillPct)}%
                          <span className="block text-[11px] font-normal text-black/65">
                            {event.ticketsSold.toLocaleString("es-ES")}/{event.totalCapacity.toLocaleString("es-ES")}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-sans text-sm font-black text-black">
                          {event.revenue.toLocaleString("es-ES")}€
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-black">
                          {fin?.totalCosts != null ? formatMoney(fin.totalCosts) : "—"}
                        </td>
                        <td className={`px-4 py-3 text-right font-mono text-xs font-bold ${fin?.margin != null && fin.margin < 0 ? "text-[#FF3B00]" : "text-black"}`}>
                          {fin?.margin != null ? `${(fin.margin * 100).toFixed(0)}%` : "—"}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-black">
                          {fin?.breakEven ? (
                            fin.breakEven.covered ? (
                              <span className="font-bold">Cubierto</span>
                            ) : (
                              <span className={fin.breakEven.upcoming ? "font-bold text-[#FF3B00]" : "font-bold"}>
                                {fin.breakEven.upcoming ? `Faltan ${fin.breakEven.missingTickets}` : "No alcanzado"}
                              </span>
                            )
                          ) : "—"}
                          {fin?.breakEven && (
                            <span className="block text-[11px] font-normal text-black/65">
                              objetivo {fin.breakEven.breakEvenTickets.toLocaleString("es-ES")}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {overviewLoading ? (
                            <span className="font-mono text-[11px] text-black/60">…</span>
                          ) : health ? (
                            <span className={health.cls}>{health.label}</span>
                          ) : (
                            <span className={HEALTH["no-plan"].cls}>{HEALTH["no-plan"].label}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={fin?.href ?? `/promoter/finance/${event.id}`}
                            className="whitespace-nowrap font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#FF3B00]"
                          >
                            Gastos →
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
    </PromoterPage>
  )
}
