"use client"

import { useEffect, useState } from "react"
import { useLoad } from "@/hooks/use-load"
import { useParams, useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { ApiError } from "@/lib/api/client"
import { createEventPlan, getEventPlan, getEventPnl, getEventSupplierInvoices } from "@/lib/api/finance"
import type { EventPnlResponse, CostLine, SupplierInvoiceResponse } from "@/lib/api/types/finance"
import { getExpensesSummary } from "@/lib/api/expense"
import { getPromoterEvents } from "@/lib/api/promoter"
import type { PromoterEvent } from "@/lib/api/types/promoter"
import { EDITORIAL_BTN_INVERSE, EDITORIAL_INPUT, EmptyBlock, EditorialBackLink, PromoterPage, SkeletonBlock } from "@/components/ui/editorial"
import { errorMessage, loadFailed, toast } from "@/lib/toast"
import { CostLinesSection } from "@/components/promoter/finance/cost-lines-section"
import { formatDate, LABEL } from "@/components/promoter/finance/event-finance-shared"
import { PnlSection } from "@/components/promoter/finance/pnl-section"
import { SupplierInvoicesSection } from "@/components/promoter/finance/supplier-invoices-section"
import { TicketVatSelect } from "@/components/promoter/finance/ticket-vat-select"
import { SalesInvoices } from "@/components/promoter/sales-invoices"

interface EventFinance {
  pnl: EventPnlResponse
  /** Sin presupuesto se enseña solo el desglose de gastos de la producción. */
  planId: string | null
  costLines: CostLine[]
  supplierInvoices: SupplierInvoiceResponse[]
}

/** `null` si el evento todavía no tiene presupuesto. */
async function loadFinance(eventId: string): Promise<EventFinance | null> {
  try {
    const pnl = await getEventPnl(eventId)
    const plan = await getEventPlan(eventId).catch(() => null)
    const supplierInvoices = await getEventSupplierInvoices(eventId).catch(() => [])
    return { pnl, planId: plan?.id ?? null, costLines: plan?.costLines ?? [], supplierInvoices }
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null
    throw e
  }
}

export default function EventFinancePage() {
  const { eventId } = useParams<{ eventId: string }>()
  const router = useRouter()

  const [event, setEvent] = useState<PromoterEvent | null>(null)
  /** Si el evento tiene producción, sus gastos viven en la ficha. Esta página queda para los que no la tienen. */
  const production = useLoad(eventId, async () => {
    const all = await getExpensesSummary().catch(() => [])
    return all.find((p) => p.production.eventId === eventId)?.production.id ?? null
  })
  const showId = production.data
  const finance = useLoad(production.loading || showId ? null : eventId, () => loadFinance(eventId))
  const { reload, setData } = finance
  const planState = finance.error ? "error" : production.loading || showId || finance.loading ? "loading" : finance.data ? "exists" : "missing"
  const { pnl = null, planId = null, costLines = [], supplierInvoices = [] } = finance.data ?? {}
  const patch = (change: (prev: EventFinance) => Partial<EventFinance>) =>
    setData((prev) => prev && { ...prev, ...change(prev) })
  const setCostLines = (update: (prev: CostLine[]) => CostLine[]) => patch((prev) => ({ costLines: update(prev.costLines) }))
  const setSupplierInvoices = (update: (prev: SupplierInvoiceResponse[]) => SupplierInvoiceResponse[]) =>
    patch((prev) => ({ supplierInvoices: update(prev.supplierInvoices) }))

  const [creatingPlan, setCreatingPlan] = useState(false)
  const [threshold, setThreshold] = useState("10")

  useEffect(() => {
    getPromoterEvents().then((events) => {
      setEvent(events.find((e) => e.id === eventId) ?? null)
    }).catch(() => {})
  }, [eventId])

  useEffect(() => {
    if (showId) router.replace(`/promoter/shows/${showId}?tab=gastos`)
  }, [showId, router])

  async function handleCreatePlan() {
    try {
      setCreatingPlan(true)
      await createEventPlan(eventId, {
        deviationThresholdPercentage: threshold.trim() !== "" ? Number(threshold) : undefined,
      })
      reload()
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo crear el presupuesto"))
    } finally {
      setCreatingPlan(false)
    }
  }

  /** El resultado cambia con cada coste. */
  function refreshPnl() {
    getEventPnl(eventId).then((updated) => patch(() => ({ pnl: updated }))).catch(loadFailed("el resultado"))
  }

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/finance" label="FINANZAS" />

      <div className="mb-8 border-b-2 border-black pb-4 sm:pb-6">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-black/65">
          {"// PRESUPUESTO Y P&L"}
        </p>
        <h1 className="editorial-title mt-1 font-sans text-[1.65rem] font-black uppercase leading-none tracking-tight text-black sm:text-5xl">
          {event?.title ?? "Evento"}
        </h1>
        {event && (
          <p className="mt-3 font-mono text-xs uppercase tracking-widest text-black/60">
            {event.venue ?? event.city} · {formatDate(event.eventDate)}
          </p>
        )}
      </div>

      {planState === "loading" && (
        <div className="space-y-4">
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-48" />
        </div>
      )}

      {planState === "error" && (
        <EmptyBlock title="No se pudo cargar la información financiera de este evento." />
      )}

      {planState === "missing" && (
        <div className="border border-black bg-white px-6 py-16 text-center">
          <p className="font-mono text-sm font-bold uppercase tracking-widest text-black">
            Este evento todavía no tiene presupuesto
          </p>
          <p className="mx-auto mt-2 max-w-sm font-mono text-xs text-black/65">
            Crea un presupuesto para empezar a registrar costes y ver el P&amp;L del evento.
          </p>
          <label className="mt-6 flex items-center justify-center gap-3">
            <span className={LABEL}>Umbral de desviación (%)</span>
            <input
              type="number"
              min="0"
              max="100"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              className={`${EDITORIAL_INPUT} w-20!`}
            />
          </label>
          <button
            onClick={handleCreatePlan}
            disabled={creatingPlan}
            className={`mt-5 ${EDITORIAL_BTN_INVERSE}`}
          >
            {creatingPlan && <Loader2 className="h-4 w-4 animate-spin" />}
            Crear presupuesto
          </button>
        </div>
      )}

      {planState === "exists" && pnl && (
        <div className="space-y-14">
          <div className="space-y-4">
            <PnlSection pnl={pnl} />
            <TicketVatSelect eventId={eventId} rate={pnl.ticketVatRate} onChanged={refreshPnl} />
          </div>

          <CostLinesSection planId={planId} costLines={costLines} onChange={setCostLines} onChanged={refreshPnl} />

          <SalesInvoices eventId={eventId} onChanged={refreshPnl} />

          <SupplierInvoicesSection eventId={eventId} costLines={costLines} invoices={supplierInvoices} onChange={setSupplierInvoices} />
        </div>
      )}
    </PromoterPage>
  )
}
