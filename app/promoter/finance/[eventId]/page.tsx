"use client"

import { useEffect, useState } from "react"
import { useLoad } from "@/hooks/use-load"
import { useParams, useRouter } from "next/navigation"
import { Loader2, Pencil, Trash2, ShieldAlert, Truck, AlertCircle } from "lucide-react"
import { ApiError } from "@/lib/api/client"
import {
  createEventPlan,
  getEventPlan,
  getEventPnl,
  deleteCostLine,
  getEventSupplierInvoices,
  validateSupplierInvoice,
  disputeSupplierInvoice,
  markSupplierInvoicePaid,
} from "@/lib/api/finance"
import type { EventPnlResponse, CostLine, CostSubcategory, SupplierInvoiceResponse } from "@/lib/api/types/finance"
import { getExpensesSummary } from "@/lib/api/expense"
import { getPromoterEvents } from "@/lib/api/promoter"
import type { PromoterEvent } from "@/lib/api/types/promoter"
import {
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EDITORIAL_INPUT,
  EmptyBlock,
  EditorialBackLink,
  PromoterPage,
  SectionHeading,
  SkeletonBlock,
} from "@/components/ui/editorial"
import { errorMessage, loadFailed, toast } from "@/lib/toast"
import { CostLineModal } from "@/components/promoter/cost-line-modal"
import { SalesInvoices } from "@/components/promoter/sales-invoices"
import { SupplierInvoiceModal } from "@/components/promoter/supplier-invoice-modal"

const SUBCATEGORY_LABEL: Record<CostSubcategory, string> = {
  ARTIST_FEE: "Caché artista",
  VENUE_RENTAL: "Alquiler de recinto",
  PRODUCTION: "Producción",
  INSURANCE: "Seguro",
  VAT_TAX: "IVA / impuestos",
  SGAE_ROYALTIES: "Derechos SGAE",
  TICKETING_COMMISSION: "Comisión de venta de entradas",
  BAR_PERCENTAGE: "Porcentaje de barra",
  OTHER: "Otros",
}

function formatDate(iso: string | null) {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
}

function formatMoney(amount: number, currency = "EUR") {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount)
}

const BADGE = "px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest"
const BADGE_NEUTRAL = `${BADGE} border border-black/40 bg-white text-black/60`
const BADGE_OUTLINE = `${BADGE} border border-black bg-white text-black`
const BADGE_SOLID = `${BADGE} border border-black bg-black text-white`
const BADGE_ALERT = `${BADGE} border border-[#FF3B00] bg-white text-[#c42e00]`
const ICON_BTN =
  "border-2 border-black p-1.5 transition-colors hover:bg-black hover:text-white disabled:opacity-40"
const SMALL_BTN =
  "inline-flex items-center gap-1 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white disabled:opacity-40"
const ROW_CARD = `flex flex-wrap items-center justify-between gap-3 p-4 ${EDITORIAL_CARD}`
const LABEL = "font-mono text-[11px] font-bold uppercase tracking-widest text-black/65"
const EMPTY_TEXT = "font-mono text-xs uppercase tracking-widest text-black/65"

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

  const [editingCostLine, setEditingCostLine] = useState<CostLine | "new" | null>(null)
  const [showSupplierInvoiceModal, setShowSupplierInvoiceModal] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)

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
    } catch {
      // no-op
    } finally {
      setCreatingPlan(false)
    }
  }

  /** El resultado cambia con cada coste. */
  function refreshPnl() {
    getEventPnl(eventId).then((updated) => patch(() => ({ pnl: updated }))).catch(loadFailed("el resultado"))
  }

  async function handleDeleteCostLine(costLineId: string) {
    if (!planId) return
    try {
      setActionId(costLineId)
      await deleteCostLine(planId, costLineId)
      setCostLines((prev) => prev.filter((c) => c.id !== costLineId))
      refreshPnl()
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo eliminar el coste"))
    } finally {
      setActionId(null)
    }
  }

  async function handleValidateSupplierInvoice(id: string) {
    try {
      setActionId(id)
      const updated = await validateSupplierInvoice(id)
      setSupplierInvoices((prev) => prev.map((i) => (i.id === id ? updated : i)))
    } catch {
      // no-op
    } finally {
      setActionId(null)
    }
  }

  async function handleDisputeSupplierInvoice(id: string) {
    try {
      setActionId(id)
      const updated = await disputeSupplierInvoice(id)
      setSupplierInvoices((prev) => prev.map((i) => (i.id === id ? updated : i)))
    } catch {
      // no-op
    } finally {
      setActionId(null)
    }
  }

  async function handleMarkSupplierInvoicePaid(id: string) {
    try {
      setActionId(id)
      const updated = await markSupplierInvoicePaid(id)
      setSupplierInvoices((prev) => prev.map((i) => (i.id === id ? updated : i)))
    } catch {
      // no-op
    } finally {
      setActionId(null)
    }
  }

  const costBreakdownEntries = pnl
    ? (Object.entries(pnl.costBreakdown) as [CostSubcategory, number][]).sort((a, b) => b[1] - a[1])
    : []
  const maxBreakdown = costBreakdownEntries.length > 0 ? costBreakdownEntries[0][1] : 0

  return (
    <>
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
            {/* ── P&L ─────────────────────────────────────── */}
            <section>
              <SectionHeading index="01" title="P&L" />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className={`p-5 ${EDITORIAL_CARD}`}>
                  <p className={LABEL}>Recaudación bruta</p>
                  <p className="mt-2 font-sans text-2xl font-black text-black">{formatMoney(pnl.grossRevenue, pnl.currency)}</p>
                </div>
                <div className={`p-5 ${EDITORIAL_CARD}`}>
                  <p className={LABEL}>Costes fijos</p>
                  <p className="mt-2 font-sans text-2xl font-black text-black">{formatMoney(pnl.totalFixedCosts, pnl.currency)}</p>
                </div>
                <div className={`p-5 ${EDITORIAL_CARD}`}>
                  <p className={LABEL}>Costes variables</p>
                  <p className="mt-2 font-sans text-2xl font-black text-black">{formatMoney(pnl.totalVariableCosts, pnl.currency)}</p>
                </div>
                <div className={`border p-5 ${pnl.netProfit < 0 ? "border-[#FF3B00] bg-white" : "border-black bg-black text-white"}`}>
                  <p className={`font-mono text-[11px] font-bold uppercase tracking-widest ${pnl.netProfit < 0 ? "text-[#c42e00]" : "text-white/60"}`}>
                    Beneficio neto
                  </p>
                  <p className={`mt-2 font-sans text-2xl font-black ${pnl.netProfit < 0 ? "text-[#FF3B00]" : ""}`}>
                    {formatMoney(pnl.netProfit, pnl.currency)}
                  </p>
                </div>
              </div>

              {costBreakdownEntries.length > 0 && (
                <div className={`mt-4 p-5 ${EDITORIAL_CARD}`}>
                  <p className={`mb-3 ${LABEL}`}>Desglose de costes</p>
                  <div className="space-y-2.5">
                    {costBreakdownEntries.map(([sub, amount]) => (
                      <div key={sub}>
                        <div className="mb-1 flex items-center justify-between font-mono text-[11px] uppercase tracking-widest">
                          <span className="text-black/70">{SUBCATEGORY_LABEL[sub] ?? sub}</span>
                          <span className="font-bold text-black">{formatMoney(amount, pnl.currency)}</span>
                        </div>
                        <div className="relative h-2 w-full overflow-hidden border border-black bg-white">
                          <div
                            className="absolute inset-y-0 left-0 bg-black transition-all"
                            style={{ width: `${maxBreakdown > 0 ? (amount / maxBreakdown) * 100 : 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* ── Cost lines ─────────────────────────────────── */}
            <section>
              <SectionHeading index="02" title="Líneas de coste" />
              {planId && (
                <div className="mb-4 flex justify-end">
                  <button onClick={() => setEditingCostLine("new")} className={SMALL_BTN}>
                    + Añadir línea
                  </button>
                </div>
              )}

              {!planId && (
                <p className={EMPTY_TEXT}>
                  El desglose de costes se muestra arriba; la edición detallada de líneas no está
                  disponible en esta sesión.
                </p>
              )}

              {planId && costLines.length === 0 && <p className={EMPTY_TEXT}>Sin líneas de coste todavía.</p>}

              {planId && costLines.length > 0 && (
                <div className="space-y-2">
                  {costLines.map((line) => (
                    <div key={line.id} className={ROW_CARD}>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className={BADGE_NEUTRAL}>{line.category === "FIXED" ? "Fijo" : "Variable"}</span>
                          <span className={LABEL}>{SUBCATEGORY_LABEL[line.subcategory] ?? line.subcategory}</span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-black">{line.description}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <p className="font-sans text-sm font-black text-black">
                          {line.category === "FIXED"
                            ? formatMoney(line.budgetedAmount ?? 0, line.currency ?? undefined)
                            : `${line.variablePercentage ?? 0}%`}
                        </p>
                        <button onClick={() => setEditingCostLine(line)} aria-label="Editar línea" className={ICON_BTN}>
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCostLine(line.id)}
                          disabled={actionId === line.id}
                          aria-label="Eliminar línea"
                          className={ICON_BTN}
                        >
                          {actionId === line.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <SalesInvoices eventId={eventId} />

            {/* ── Facturas de proveedor ─────────────────────── */}
            <section>
              <SectionHeading index="03" title="Facturas de proveedor" />
              <div className="mb-4 flex justify-end">
                <button onClick={() => setShowSupplierInvoiceModal(true)} className={SMALL_BTN}>
                  + Registrar factura
                </button>
              </div>

              {supplierInvoices.length === 0 ? (
                <p className={EMPTY_TEXT}>Sin facturas de proveedor todavía.</p>
              ) : (
                <div className="space-y-2">
                  {supplierInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className={`flex flex-wrap items-center justify-between gap-3 p-4 ${
                        inv.deviationExceedsThreshold ? "border-2 border-[#FF3B00] bg-white" : EDITORIAL_CARD
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={
                              inv.status === "PAID" ? BADGE_SOLID
                              : inv.status === "DISPUTED" ? BADGE_ALERT
                              : inv.status === "VALIDATED" ? BADGE_OUTLINE
                              : BADGE_NEUTRAL
                            }
                          >
                            {inv.status}
                          </span>
                          <Truck className="h-3.5 w-3.5 text-black/60" />
                          <span className="text-sm font-semibold text-black">{inv.supplierName}</span>
                          {inv.deviationExceedsThreshold && (
                            <span className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">
                              <ShieldAlert className="h-3 w-3" />
                              +{inv.deviationPercentage?.toFixed(1)}% sobre presupuesto
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">
                          Factura {inv.supplierInvoiceNumber} · Vence {formatDate(inv.dueDate)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <p className="font-sans text-sm font-black text-black">{formatMoney(inv.amount + inv.taxAmount, inv.currency)}</p>
                        {inv.status === "PENDING_REVIEW" && (
                          <button
                            onClick={() => handleValidateSupplierInvoice(inv.id)}
                            disabled={actionId === inv.id}
                            className={SMALL_BTN}
                          >
                            Validar
                          </button>
                        )}
                        {inv.status === "VALIDATED" && (
                          <button
                            onClick={() => handleMarkSupplierInvoicePaid(inv.id)}
                            disabled={actionId === inv.id}
                            className={SMALL_BTN}
                          >
                            Pagada
                          </button>
                        )}
                        {inv.status !== "PAID" && (
                          <button
                            onClick={() => handleDisputeSupplierInvoice(inv.id)}
                            disabled={actionId === inv.id}
                            title="Disputar factura"
                            aria-label="Disputar factura"
                            className={ICON_BTN}
                          >
                            <AlertCircle className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </PromoterPage>

      {planId && editingCostLine && (
        <CostLineModal
          planId={planId}
          costLine={editingCostLine === "new" ? null : editingCostLine}
          onClose={() => setEditingCostLine(null)}
          onSaved={(line) => {
            setCostLines((prev) => {
              const exists = prev.some((c) => c.id === line.id)
              return exists ? prev.map((c) => (c.id === line.id ? line : c)) : [...prev, line]
            })
            refreshPnl()
          }}
        />
      )}

      {showSupplierInvoiceModal && (
        <SupplierInvoiceModal
          eventId={eventId}
          costLines={costLines}
          onClose={() => setShowSupplierInvoiceModal(false)}
          onCreated={(inv) => setSupplierInvoices((prev) => [inv, ...prev])}
        />
      )}
    </>
  )
}
