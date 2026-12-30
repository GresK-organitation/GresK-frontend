"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { TrendingUp } from "lucide-react"
import { getPromoterDashboard, getPromoterEvents } from "@/lib/api/promoter"
import type { PromoterDashboard, PromoterEvent } from "@/lib/api/types/promoter"
import { AttentionList } from "@/components/promoter/finance/attention-list"
import { EventProfitability } from "@/components/promoter/finance/event-profitability"
import { FinanceKpis } from "@/components/promoter/finance/finance-kpis"
import { CashFlowCalendar } from "@/components/promoter/cash-flow-calendar"
import { loadFinanceOverview, type FinanceOverview } from "@/lib/promoter/finance-overview"
import { EDITORIAL_BTN, EditorialPageTitle, PromoterPage, SectionHeading, SkeletonBlock } from "@/components/ui/editorial"
import { loadFailed } from "@/lib/toast"

export default function FinancePage() {
  const [dashboard, setDashboard] = useState<PromoterDashboard | null>(null)
  const [events, setEvents] = useState<PromoterEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [overview, setOverview] = useState<FinanceOverview | null>(null)
  const [overviewLoading, setOverviewLoading] = useState(true)

  useEffect(() => {
    Promise.all([getPromoterDashboard(), getPromoterEvents()])
      .then(([dash, evts]) => {
        setDashboard(dash)
        setEvents(evts)
        // El resumen financiero depende de los eventos; se carga aparte para no
        // bloquear el primer pintado de la página.
        loadFinanceOverview(evts)
          .then(setOverview)
          .catch(loadFailed("los resultados por evento"))
          .finally(() => setOverviewLoading(false))
      })
      .catch(() => { loadFailed("las finanzas")(); setOverviewLoading(false) })
      .finally(() => setLoading(false))
  }, [])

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

        {overviewLoading ? <SkeletonBlock className="mb-10 h-28" /> : overview && <AttentionList items={overview.attention} />}

        <FinanceKpis dashboard={dashboard} events={events} overview={overview} loading={overviewLoading} />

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

        <EventProfitability events={events} overview={overview} loading={overviewLoading} />
    </PromoterPage>
  )
}
