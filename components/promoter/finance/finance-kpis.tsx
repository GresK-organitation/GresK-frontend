"use client"

import dynamic from "next/dynamic"
import { useMemo, type ElementType, type ReactNode } from "react"
import { Euro, Percent, Wallet, ArrowDownToLine, ArrowUpFromLine, PiggyBank } from "lucide-react"
import type { PromoterDashboard, PromoterEvent } from "@/lib/api/types/promoter"
import { type FinanceOverview } from "@/lib/promoter/finance-overview"
import { EDITORIAL_CARD, SkeletonBlock } from "@/components/ui/editorial"

/** La librería de gráficos se descarga aparte: las cifras no la esperan. */
const KpiSparkline = dynamic(() => import("@/components/promoter/kpi-sparkline").then((m) => m.KpiSparkline), { ssr: false })

function formatMoney(amount: number) {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(amount)
}

/** Las seis cifras de cabecera. Las de coste y margen llegan después que las de ventas. */
export function FinanceKpis({ dashboard, events, overview, loading }: {
  dashboard: PromoterDashboard | null
  events: PromoterEvent[]
  overview: FinanceOverview | null
  loading: boolean
}) {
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

  return (
    <section className="mb-4 grid gap-4 sm:grid-cols-3">
      <KpiCard icon={Euro} label="Recaudación total">
        <p className="mt-3 font-sans text-4xl font-black tracking-tight text-black">
          {(dashboard?.totalRevenue ?? 0).toLocaleString("es-ES")}€
        </p>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">{dashboard?.totalEvents ?? 0} eventos</p>
        {kpiSeries.revenue.length >= 2 && (
          <div className="mt-3 min-h-10">
            <KpiSparkline data={kpiSeries.revenue} color="#000000" heightClass="h-10" />
          </div>
        )}
      </KpiCard>
      <KpiCard icon={PiggyBank} label="Beneficio neto" loading={loading}>
        <p className={`mt-3 font-sans text-4xl font-black tracking-tight ${overview && overview.netProfit < 0 ? "text-[#c42e00]" : "text-black"}`}>
          {formatMoney(overview?.netProfit ?? 0)}
        </p>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">
          {overview?.eventsWithPlan ?? 0} de {overview?.eventsAnalyzed ?? 0} eventos con gastos apuntados
        </p>
      </KpiCard>
      <KpiCard icon={Percent} label="Margen" loading={loading}>
        <p className={`mt-3 font-sans text-4xl font-black tracking-tight ${overview?.margin != null && overview.margin < 0 ? "text-[#c42e00]" : "text-black"}`}>
          {overview?.margin != null ? `${(overview.margin * 100).toFixed(0)}%` : "—"}
        </p>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">beneficio / ingresos</p>
      </KpiCard>
      <KpiCard icon={Wallet} label="Costes totales" loading={loading}>
        <p className="mt-3 font-sans text-4xl font-black tracking-tight text-black">
          {formatMoney(overview?.totalCosts ?? 0)}
        </p>
      </KpiCard>
      <KpiCard icon={ArrowDownToLine} label="Pendiente de cobro" loading={loading}>
        <p className="mt-3 font-sans text-4xl font-black tracking-tight text-black">{formatMoney(overview?.receivable ?? 0)}</p>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">facturas emitidas sin cobrar</p>
      </KpiCard>
      <KpiCard icon={ArrowUpFromLine} label="Pendiente de pago" loading={loading}>
        <p className="mt-3 font-sans text-4xl font-black tracking-tight text-black">{formatMoney(overview?.payable ?? 0)}</p>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">gastos aprobados o por revisar, con impuestos</p>
      </KpiCard>
    </section>
  )
}

function KpiCard({ icon: Icon, label, loading = false, children }: {
  icon: ElementType
  label: string
  loading?: boolean
  children: ReactNode
}) {
  return (
    <div className={`p-6 ${EDITORIAL_CARD}`}>
      <div className="flex items-center gap-2 text-black/60">
        <Icon className="h-4 w-4" />
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest">{label}</span>
      </div>
      {loading ? <SkeletonBlock className="mt-3 h-10" /> : children}
    </div>
  )
}
