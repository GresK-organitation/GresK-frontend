"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  X,
} from "lucide-react"
import {
  getShow,
  holdShow,
  confirmShow,
  openSales,
  startExecution,
  finishShow,
  settleShow,
  cancelShow,
  simulateShow,
  duplicateShow,
  getShowTimeline,
  addTimelineEntry,
  type ShowResponse,
  type ShowStatus,
  type CostLineItem,
  type FinancialViabilityReport,
  type ShowLogEntryResponse,
} from "@/lib/api/shows"
import { getShowOverview, type ShowOverview } from "@/lib/api/overview"
import { errorMessage, toast } from "@/lib/toast"
import { ShowStageBar } from "@/components/promoter/show/show-stage-bar"
import { NextStepCard, type StepKind } from "@/components/promoter/show/next-step-card"
import { DocumentsPanel } from "@/components/promoter/show/documents-panel"
import { ShowTabBar, isShowTab, type ShowTabId } from "@/components/promoter/show/show-tabs"
import {
  SummaryTiles,
  ContractsPanel,
  EmailsPanel,
  TechnicalPanel,
  PaymentsPanel,
  TasksPanel,
} from "@/components/promoter/show/show-panels"
import { ListingSection } from "@/components/promoter/show-listing-section"
import { EarlyAccessSection } from "@/components/promoter/early-access-section"
import { EventMusicDnaInsights } from "@/components/promoter/event-music-dna-insights"
import { DuplicateShowModal } from "@/components/promoter/duplicate-show-modal"
import { ShowDashboard } from "@/components/promoter/show-dashboard"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EDITORIAL_INPUT,
  EditorialBackLink,
  EmptyBlock,
  PromoterPage,
  SectionHeading,
  SkeletonBlock,
  editorialStatusBadge,
} from "@/components/ui/editorial"

const COST_CATEGORIES: { label: string; value: CostLineItem["category"] }[] = [
  { label: "Alquiler de sala", value: "VENUE_RENTAL" },
  { label: "Caché artistas", value: "ARTIST_FEES" },
  { label: "Producción / técnica", value: "PRODUCTION_TECHNICAL" },
  { label: "Marketing", value: "MARKETING" },
  { label: "Seguridad", value: "SECURITY" },
  { label: "Seguro", value: "INSURANCE" },
  { label: "Personal", value: "STAFF" },
  { label: "Comisiones de venta", value: "TICKETING_FEES" },
  { label: "Otro", value: "OTHER" },
]

const STATUS_META: Record<ShowStatus, { label: string; className: string }> = {
  BORRADOR:      { label: "Borrador",     className: editorialStatusBadge("neutral") },
  OPCION_HOLD:   { label: "Opción",       className: editorialStatusBadge("warning") },
  CONFIRMADO:    { label: "Confirmado",   className: editorialStatusBadge("success") },
  EN_VENTA:      { label: "En venta",     className: editorialStatusBadge("success") },
  EN_EJECUCION:  { label: "En ejecución", className: editorialStatusBadge("success") },
  FINALIZADO:    { label: "Finalizado",   className: editorialStatusBadge("info") },
  LIQUIDADO:     { label: "Liquidado",    className: editorialStatusBadge("neutral") },
  CANCELADO:     { label: "Cancelado",    className: editorialStatusBadge("error") },
}

const LABEL = "font-mono text-[11px] font-bold uppercase tracking-widest text-black/65"

export default function ShowDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [show, setShow] = useState<ShowResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionError, setActionError] = useState<string | null>(null)
  const [acting, setActing] = useState(false)
  const [showSettleModal, setShowSettleModal] = useState(false)
  const [showDuplicateModal, setShowDuplicateModal] = useState(false)
  const [overview, setOverview] = useState<ShowOverview | null>(null)
  const [overviewError, setOverviewError] = useState<string | null>(null)
  const [tab, setTab] = useState<ShowTabId>("resumen")
  const [now] = useState(() => Date.now())

  const load = useCallback(() => {
    return getShow(id).then(setShow).catch((e) => toast.error(errorMessage(e, "No se pudo cargar la producción.")))
  }, [id])

  // Expediente: todo lo que cuelga de la producción. Si falla, el resto de la ficha sigue funcionando.
  const loadOverview = useCallback(() => {
    setOverviewError(null)
    return getShowOverview(id)
      .then(setOverview)
      .catch(() => setOverviewError("No se pudo cargar el expediente de esta producción. Inténtalo de nuevo."))
  }, [id])

  useEffect(() => {
    load().finally(() => setLoading(false))
    loadOverview()
  }, [load, loadOverview])

  // La pestaña activa vive en la URL (?tab=contratos) para poder compartir o recargar sin perder el sitio.
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab")
    if (isShowTab(t)) setTab(t)
  }, [])

  function changeTab(next: ShowTabId) {
    setTab(next)
    const params = new URLSearchParams(window.location.search)
    params.set("tab", next)
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`)
  }

  async function runAction(fn: (id: string) => Promise<ShowResponse>) {
    setActing(true)
    setActionError(null)
    try {
      const updated = await fn(id)
      setShow(updated)
      loadOverview()
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Error al ejecutar la acción")
    } finally {
      setActing(false)
    }
  }

  if (loading) {
    return (
      <PromoterPage>
        <SkeletonBlock className="h-40" />
      </PromoterPage>
    )
  }
  if (!show) {
    return (
      <PromoterPage>
        <EditorialBackLink href="/promoter/productions" label="PRODUCCIONES" />
        <EmptyBlock title="Show no encontrado" />
      </PromoterPage>
    )
  }

  const meta = STATUS_META[show.status]
  const requirements = overview?.readiness.requirements ?? null

  async function runStep(kind: StepKind) {
    switch (kind) {
      case "hold": return runAction(holdShow)
      case "confirm": return runAction(confirmShow)
      case "openSales": return runAction(openSales)
      case "start": return runAction(startExecution)
      case "finish": return runAction(finishShow)
      case "settle": return setShowSettleModal(true)
      case "duplicate": return setShowDuplicateModal(true)
      case "cancel":
        if (!window.confirm("¿Descartar esta producción? Pasará a «Cancelada» y dejará de aparecer entre las próximas.")) return
        return runAction((showId) => cancelShow(showId))
      case "celebrated":
        // Se celebró: recorre los pasos que faltan para dejarla finalizada y lista para liquidar.
        return runAction(async (showId) => {
          const started = await startExecution(showId)
          return started.status === "EN_EJECUCION" ? finishShow(showId) : started
        })
    }
  }

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/productions" label="Producciones" />

      {/* Cabecera */}
      <section className="mb-6 border border-black bg-black p-6 text-white md:p-8">
        <span className={`${meta.className} inline-block`}>{meta.label}</span>
        <h1 className="editorial-title mt-3 font-sans text-3xl font-black uppercase leading-none tracking-tight md:text-5xl">{show.name}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px] font-bold uppercase tracking-widest text-white/70">
          {show.scheduledDate && (
            <span>
              {new Date(show.scheduledDate).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })}
            </span>
          )}
          {show.venueBooking ? (
            <>
              <span>{show.venueBooking.venueName}</span>
              <span>{show.venueBooking.capacityConfigLabel} · {show.venueBooking.confirmedCapacity.toLocaleString("es-ES")} pax</span>
            </>
          ) : (
            <span className="text-[#FF3B00]">[ ! ] Sin recinto asignado</span>
          )}
        </div>

        {show.status === "OPCION_HOLD" && show.holdWindow && (
          <HoldCountdown expiresAt={show.holdWindow.expiresAt} onExpire={load} />
        )}
      </section>

      <ShowStageBar status={show.status} />

      <NextStepCard show={show} requirements={requirements} busy={acting} now={now} onRun={runStep} />
      {actionError && <p className="mb-6 text-sm font-semibold text-[#FF3B00]">{actionError}</p>}

      {showSettleModal && (
        <SettleModal
          onClose={() => setShowSettleModal(false)}
          onConfirm={async (payload) => {
            setActing(true)
            setActionError(null)
            try {
              const updated = await settleShow(id, payload)
              setShow(updated)
              setShowSettleModal(false)
            } catch (e) {
              setActionError(e instanceof Error ? e.message : "Error al liquidar el show")
            } finally {
              setActing(false)
            }
          }}
        />
      )}

      {showDuplicateModal && (
        <DuplicateShowModal
          defaultName={`${show.name} (copia)`}
          onClose={() => setShowDuplicateModal(false)}
          onConfirm={async (name) => {
            setActing(true)
            setActionError(null)
            try {
              const created = await duplicateShow(id, { name })
              setShowDuplicateModal(false)
              router.push(`/promoter/shows/${created.id}`)
            } catch (e) {
              setActionError(e instanceof Error ? e.message : "Error al duplicar el show")
            } finally {
              setActing(false)
            }
          }}
        />
      )}

      <ShowTabBar
        active={tab}
        onChange={changeTab}
        counts={{
          contratos: overview?.contracts.length,
          emails: overview?.emails.length,
          tareas: overview?.tasks.length,
        }}
      />

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "resumen" && (
          <>
            {overview && <SummaryTiles overview={overview} onOpen={changeTab} />}
            {!overview && overviewError && <OverviewError message={overviewError} onRetry={loadOverview} />}
            {show.status !== "CANCELADO" && <ShowDashboard show={show} />}
          </>
        )}

        {tab === "ficha" && (
          <>
            {overview && overview.artists.length > 0 && (
              <p className="mb-4 text-sm text-black/80">
                <span className="font-bold">Cartel:</span> {overview.artists.join(" · ")}
              </p>
            )}
            {(show.status === "BORRADOR" || show.status === "OPCION_HOLD" || show.status === "CONFIRMADO") ? (
              <ListingSection show={show} onShowUpdate={setShow} />
            ) : show.linkedMarketplaceEventId ? (
              <p className="mb-4 text-sm text-black/80">
                La ficha pública ya está publicada.{" "}
                <Link href={`/events/${show.linkedMarketplaceEventId}`} className="font-semibold underline underline-offset-4">Ver la ficha</Link>
              </p>
            ) : null}
            {show.linkedMarketplaceEventId && <EarlyAccessSection eventId={show.linkedMarketplaceEventId} />}
            {show.linkedMarketplaceEventId && <EventMusicDnaInsights eventId={show.linkedMarketplaceEventId} />}
          </>
        )}

        {tab === "contratos" && (overview
          ? <ContractsPanel show={show} overview={overview} reload={loadOverview} />
          : <OverviewFallback error={overviewError} onRetry={loadOverview} />)}

        {tab === "tecnica" && (overview
          ? <TechnicalPanel show={show} overview={overview} />
          : <OverviewFallback error={overviewError} onRetry={loadOverview} />)}

        {tab === "pagos" && (overview
          ? (
            <PaymentsPanel
              show={show}
              overview={overview}
              simulator={
                show.status !== "FINALIZADO" && show.status !== "LIQUIDADO" && show.status !== "CANCELADO"
                  ? <SimulatorSection showId={id} capacity={show.venueBooking?.confirmedCapacity ?? 0} />
                  : null
              }
            />
          )
          : <OverviewFallback error={overviewError} onRetry={loadOverview} />)}

        {tab === "emails" && (overview
          ? <EmailsPanel show={show} overview={overview} reload={loadOverview} />
          : <OverviewFallback error={overviewError} onRetry={loadOverview} />)}

        {tab === "documentos" && <DocumentsPanel showId={id} />}

        {tab === "tareas" && (overview
          ? <TasksPanel show={show} overview={overview} reload={loadOverview} />
          : <OverviewFallback error={overviewError} onRetry={loadOverview} />)}

        {tab === "actividad" && <TimelineSection showId={id} refreshKey={show.status} />}
      </div>
    </PromoterPage>
  )
}

function OverviewError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-[#FF3B00] bg-white px-4 py-3">
      <p className="text-sm font-semibold text-[#FF3B00]">{message}</p>
      <button onClick={onRetry} className={EDITORIAL_BTN}>Reintentar</button>
    </div>
  )
}

function OverviewFallback({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  if (error) return <OverviewError message={error} onRetry={onRetry} />
  return <SkeletonBlock className="h-40" />
}

// ── Countdown de hold ────────────────────────────────────────────────────────

function HoldCountdown({ expiresAt, onExpire }: { expiresAt: string; onExpire: () => void }) {
  const [remaining, setRemaining] = useState(() => new Date(expiresAt).getTime() - Date.now())

  useEffect(() => {
    const id = setInterval(() => {
      const diff = new Date(expiresAt).getTime() - Date.now()
      setRemaining(diff)
      if (diff <= 0) {
        clearInterval(id)
        onExpire()
      }
    }, 1000)
    return () => clearInterval(id)
  }, [expiresAt, onExpire])

  if (remaining <= 0) return null

  const totalSeconds = Math.floor(remaining / 1000)
  const hh = String(Math.floor(totalSeconds / 3600)).padStart(2, "0")
  const mm = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0")
  const ss = String(totalSeconds % 60).padStart(2, "0")

  return (
    <div className="mt-4 inline-block border border-[#FF3B00] px-3 py-2 font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]">
      La opción caduca en {hh}:{mm}:{ss}
    </div>
  )
}

// ── Modal liquidar show ──────────────────────────────────────────────────────

function SettleModal({
  onClose,
  onConfirm,
}: {
  onClose: () => void
  onConfirm: (payload: { actualAttendance?: number; actualRevenue: number; actualCosts: number }) => void
}) {
  const [actualAttendance, setActualAttendance] = useState("")
  const [actualRevenue, setActualRevenue] = useState("")
  const [actualCosts, setActualCosts] = useState("")

  const valid = actualRevenue.trim().length > 0 && actualCosts.trim().length > 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-md border-2 border-black bg-white p-6">
        <div className="flex items-center justify-between border-b-2 border-black pb-3">
          <h2 className="font-sans text-xl font-black uppercase tracking-tight text-black">Liquidar show</h2>
          <button onClick={onClose} aria-label="Cerrar" className="flex h-8 w-8 items-center justify-center border-2 border-black hover:bg-black hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className={`mt-3 ${LABEL}`}>Registra los datos reales para cerrar el show.</p>
        <div className="mt-5 space-y-3">
          <div>
            <label className={LABEL}>Asistencia real (opcional)</label>
            <input type="number" min="0" value={actualAttendance} onChange={(e) => setActualAttendance(e.target.value)} className={`mt-1.5 ${EDITORIAL_INPUT}`} />
          </div>
          <div>
            <label className={LABEL}>Ingresos reales</label>
            <input type="number" min="0" step="0.01" value={actualRevenue} onChange={(e) => setActualRevenue(e.target.value)} className={`mt-1.5 ${EDITORIAL_INPUT}`} />
          </div>
          <div>
            <label className={LABEL}>Costes reales</label>
            <input type="number" min="0" step="0.01" value={actualCosts} onChange={(e) => setActualCosts(e.target.value)} className={`mt-1.5 ${EDITORIAL_INPUT}`} />
          </div>
        </div>
        <button
          onClick={() => valid && onConfirm({
            actualRevenue: parseFloat(actualRevenue),
            actualCosts: parseFloat(actualCosts),
            ...(actualAttendance ? { actualAttendance: parseInt(actualAttendance) } : {}),
          })}
          disabled={!valid}
          className={`mt-6 w-full ${EDITORIAL_BTN_INVERSE}`}
        >
          Liquidar
        </button>
      </div>
    </div>
  )
}

// ── Simulador (recalculable) ────────────────────────────────────────────────

function SimulatorSection({ showId, capacity }: { showId: string; capacity: number }) {
  const storageKey = `gresk_show_costs_${showId}`
  const [costLineItems, setCostLineItems] = useState<CostLineItem[]>([])
  const [avgTicketPrice, setAvgTicketPrice] = useState("")
  const [expectedSelloutPercent, setExpectedSelloutPercent] = useState("70")
  const [report, setReport] = useState<FinancialViabilityReport | null>(null)
  const [calculating, setCalculating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved) {
        const parsed = JSON.parse(saved)
        setCostLineItems(parsed.costLineItems ?? [])
        setAvgTicketPrice(parsed.avgTicketPrice ?? "")
        setExpectedSelloutPercent(parsed.expectedSelloutPercent ?? "70")
      }
    } catch { /* localStorage no disponible */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ costLineItems, avgTicketPrice, expectedSelloutPercent }))
    } catch { /* localStorage no disponible */ }
  }, [costLineItems, avgTicketPrice, expectedSelloutPercent, storageKey])

  function addLineItem() {
    setCostLineItems((p) => [...p, { category: "VENUE_RENTAL", label: "", amount: 0, nature: "FIXED" }])
  }
  function updateLineItem(idx: number, patch: Partial<CostLineItem>) {
    setCostLineItems((p) => p.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
  }
  function removeLineItem(idx: number) {
    setCostLineItems((p) => p.filter((_, i) => i !== idx))
  }

  async function handleCalculate() {
    setError(null)
    setCalculating(true)
    try {
      const result = await simulateShow(showId, {
        costLineItems,
        avgTicketPrice: parseFloat(avgTicketPrice) || 0,
        expectedSelloutPercent: parseFloat(expectedSelloutPercent) || 0,
        currency: "EUR",
      })
      setReport(result)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al calcular")
    } finally {
      setCalculating(false)
    }
  }

  return (
    <section className={`mb-6 p-6 ${EDITORIAL_CARD}`}>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between text-left">
        <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">
          <span className="text-[#FF3B00]">{"//"}</span> Simulador de viabilidad
        </h2>
        <span className="font-mono text-xs font-bold uppercase tracking-widest text-black">{open ? "Ocultar" : "Mostrar"}</span>
      </button>

      {open && (
        <div className="mt-5">
          {!capacity && (
            <p className="mb-4 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00]">
              <AlertTriangle className="h-3.5 w-3.5" />
              Asigna un recinto y aforo antes de simular.
            </p>
          )}

          <div className="mb-2 flex items-center justify-between">
            <label className={LABEL}>Costes</label>
            <button onClick={addLineItem} className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black hover:text-[#FF3B00]">
              <Plus className="h-3 w-3" />
              Añadir coste
            </button>
          </div>
          <div className="space-y-2">
            {costLineItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 items-center gap-2 border border-black bg-white p-2">
                <select value={item.category} onChange={(e) => updateLineItem(idx, { category: e.target.value as CostLineItem["category"] })} className="col-span-3 border border-black bg-white px-1.5 py-1 font-mono text-[11px] font-bold uppercase text-black focus:outline-none">
                  {COST_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
                <input value={item.label} onChange={(e) => updateLineItem(idx, { label: e.target.value })} placeholder="Concepto" className="col-span-4 bg-transparent font-mono text-xs text-black placeholder:text-black/60 focus:outline-none" />
                <input type="number" min="0" step="0.01" value={item.amount || ""} onChange={(e) => updateLineItem(idx, { amount: parseFloat(e.target.value) || 0 })} placeholder="0.00" className="col-span-2 bg-transparent font-mono text-xs font-bold text-black placeholder:text-black/60 focus:outline-none" />
                <select value={item.nature} onChange={(e) => updateLineItem(idx, { nature: e.target.value as CostLineItem["nature"] })} className="col-span-2 border border-black bg-white px-1.5 py-1 font-mono text-[9px] font-bold uppercase text-black focus:outline-none">
                  <option value="FIXED">Fijo</option>
                  <option value="VARIABLE_PER_ATTENDEE">Por asistente</option>
                </select>
                <button onClick={() => removeLineItem(idx)} aria-label="Quitar coste" className="col-span-1 flex justify-end text-black/65 hover:text-[#FF3B00]">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={LABEL}>Precio medio de entrada (€)</label>
              <input type="number" min="0" step="0.5" value={avgTicketPrice} onChange={(e) => setAvgTicketPrice(e.target.value)} className={`mt-1.5 ${EDITORIAL_INPUT}`} />
            </div>
            <div>
              <label className={LABEL}>% de aforo esperado</label>
              <input type="number" min="1" max="100" value={expectedSelloutPercent} onChange={(e) => setExpectedSelloutPercent(e.target.value)} className={`mt-1.5 ${EDITORIAL_INPUT}`} />
            </div>
          </div>

          {error && <p className="mt-3 font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]">[ ! ] {error}</p>}

          <button
            onClick={handleCalculate}
            disabled={calculating || !capacity || !avgTicketPrice}
            className={`mt-4 ${EDITORIAL_BTN_INVERSE}`}
          >
            {calculating ? "Calculando…" : "Calcular viabilidad"}
          </button>

          {report && (
            <div className="mt-5 grid grid-cols-2 gap-px border border-black bg-black sm:grid-cols-3">
              <div className="col-span-2 bg-white p-4 sm:col-span-3">
                <span className={`${editorialStatusBadge(report.viable ? "success" : "warning")} inline-flex items-center gap-1`}>
                  {report.viable ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                  {report.viable ? "Viable" : "Ajustado"}
                </span>
              </div>
              <Stat label="Punto de equilibrio" value={`${report.breakEvenAttendees.toLocaleString("es-ES")} pax`} />
              <Stat label="Beneficio proyectado" value={`${report.projectedProfit.toLocaleString("es-ES")}€`} negative={report.projectedProfit < 0} />
              <Stat label="Margen de seguridad" value={`${report.marginOfSafetyPercent.toFixed(1)}%`} />
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function Stat({ label, value, negative }: { label: string; value: string; negative?: boolean }) {
  return (
    <div className="bg-white p-4">
      <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/65">{label}</p>
      <p className={`mt-1 font-sans text-xl font-black ${negative ? "text-[#FF3B00]" : "text-black"}`}>{value}</p>
    </div>
  )
}

// ── Bitácora ─────────────────────────────────────────────────────────────────

function TimelineSection({ showId, refreshKey }: { showId: string; refreshKey: string }) {
  const [entries, setEntries] = useState<ShowLogEntryResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [actor, setActor] = useState("")
  const [description, setDescription] = useState("")
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    return getShowTimeline(showId).then(setEntries).catch(console.error)
  }, [showId])

  // refreshKey (el status del show) fuerza refetch tras cada transición de estado —
  // las entradas STATUS_CHANGE las crea el backend, no el propio componente.
  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [load, refreshKey])

  async function handleAdd() {
    if (!actor.trim() || !description.trim()) return
    setSaving(true)
    try {
      await addTimelineEntry(showId, { type: "NOTE", actor: actor.trim(), description: description.trim() })
      setDescription("")
      await load()
    } catch (e) {
      console.error(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={`p-6 ${EDITORIAL_CARD}`}>
      <SectionHeading index="//" title="Bitácora" />

      <div className="flex flex-wrap gap-2">
        <input
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          placeholder="Autor"
          className={`${EDITORIAL_INPUT} w-32`}
        />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="Añadir nota a la bitácora…"
          className={`${EDITORIAL_INPUT} min-w-0 flex-1`}
        />
        <button
          onClick={handleAdd}
          disabled={saving || !actor.trim() || !description.trim()}
          className={EDITORIAL_BTN_INVERSE}
        >
          Añadir
        </button>
      </div>

      {loading ? (
        <SkeletonBlock className="mt-5 h-20" />
      ) : (
        <div className="mt-5 space-y-3">
          {[...entries].reverse().map((entry) => (
            <div key={entry.id} className="flex items-start gap-3">
              <div className={`mt-1.5 h-2 w-2 shrink-0 ${entry.type === "STATUS_CHANGE" ? "bg-[#FF3B00]" : "border border-black bg-white"}`} />
              <div className="min-w-0 flex-1">
                <p className={`text-sm ${entry.type === "STATUS_CHANGE" ? "font-bold text-black" : "font-medium text-black/80"}`}>
                  {entry.description}
                  {entry.type !== "STATUS_CHANGE" && <span className="ml-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">— {entry.actor}</span>}
                </p>
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                  {new Date(entry.occurredAt).toLocaleString("es-ES")}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
