"use client"

import { HelpTip } from "@/components/ui/help-tip"
import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Calendar,
  MapPin,
  Users,
  Rocket,
  Zap,
  Clock,
  Tag,
  X,
  Search,
  Copy,
  AlertTriangle,
} from "lucide-react"
import { errorMessage, toast } from "@/lib/toast"
import { SavedViews, type SavedView } from "@/components/promoter/saved-views"
import { getShows, duplicateShow, cancelShow, SHOW_DRAFT_STORAGE_KEY, type ShowResponse, type ShowStatus } from "@/lib/api/shows"
import { getPromoterEvents, type PromoterEvent } from "@/lib/api/promoter"
import { updateFlashDeal } from "@/lib/api/events"
import { statusClasses } from "@/lib/status-colors"
import { DuplicateShowModal } from "@/components/promoter/duplicate-show-modal"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
  editorialTabClass,
} from "@/components/ui/editorial"

// ── Estado combinado ─────────────────────────────────────────────────────────
// Cada producción es un Show (siempre) con, opcionalmente, el Event público
// vinculado. Son dos aggregates separados por diseño (Show = producción
// interna con P&L, Event = ficha de venta pública) — esta página solo unifica
// la VISTA de listado para que el promotor no tenga que saltar entre dos
// secciones para ver el mismo concierto. Un Event sin Show (huérfano) se trata
// con una etapa equivalente derivada del estado de su ficha.

interface Production {
  key: string
  show: ShowResponse | null
  event: PromoterEvent | null
}

const STAGES: { status: ShowStatus; label: string }[] = [
  { status: "BORRADOR", label: "Borrador" },
  { status: "OPCION_HOLD", label: "Opción" },
  { status: "CONFIRMADO", label: "Confirmado" },
  { status: "EN_VENTA", label: "En venta" },
  { status: "EN_EJECUCION", label: "En ejecución" },
  { status: "FINALIZADO", label: "Finalizado" },
  { status: "LIQUIDADO", label: "Liquidado" },
]
const STAGE_LABEL: Record<ShowStatus, string> = {
  ...Object.fromEntries(STAGES.map((s) => [s.status, s.label])),
  CANCELADO: "Cancelado",
} as Record<ShowStatus, string>

const EVENT_STATUS_LABEL: Record<string, string> = {
  DRAFT: "Ficha en borrador",
  PUBLISHED: "Ficha publicada",
  LAST_MINUTE: "Ficha en vivo",
  COMPLETED: "Ficha finalizada",
  CANCELLED: "Ficha cancelada",
  SOLD_OUT: "Entradas agotadas",
}

/** Etapa efectiva: la del Show o, en eventos huérfanos, la equivalente a su ficha. */
function effectiveStatus(p: Production): ShowStatus {
  if (p.show) return p.show.status
  switch (p.event?.status) {
    case "PUBLISHED":
    case "LAST_MINUTE":
    case "SOLD_OUT": return "EN_VENTA"
    case "COMPLETED": return "FINALIZADO"
    case "CANCELLED": return "CANCELADO"
    default: return "BORRADOR"
  }
}

const CLOSED: ShowStatus[] = ["FINALIZADO", "LIQUIDADO", "CANCELADO"]
const isClosed = (p: Production) => CLOSED.includes(effectiveStatus(p))
const isOnSale = (p: Production) => ["EN_VENTA", "EN_EJECUCION"].includes(effectiveStatus(p))

/** Combinación de filtros de la lista, para las vistas guardadas. */
interface ProductionsView { segment: Segment; stage: ShowStatus | "all"; attention: boolean; search: string; week: boolean }
const PRODUCTIONS_DEFAULT: ProductionsView = { segment: "proximas", stage: "all", attention: false, search: "", week: false }
const PRODUCTIONS_VIEWS: SavedView<ProductionsView>[] = [
  { id: "week", label: "Esta semana", state: { ...PRODUCTIONS_DEFAULT, week: true } },
  { id: "options", label: "Opciones por caducar", state: { ...PRODUCTIONS_DEFAULT, segment: "todas", stage: "OPCION_HOLD" } },
  { id: "attention", label: "Requieren atención", state: { ...PRODUCTIONS_DEFAULT, segment: "todas", attention: true } },
  { id: "toclose", label: "Por cerrar", state: { ...PRODUCTIONS_DEFAULT, segment: "porcerrar" } },
]

type Segment = "proximas" | "venta" | "porcerrar" | "pasadas" | "todas"
const SEGMENTS: { id: Segment; label: string }[] = [
  { id: "proximas", label: "Próximas" },
  { id: "venta", label: "En venta" },
  { id: "porcerrar", label: "Por cerrar" },
  { id: "pasadas", label: "Cerradas" },
  { id: "todas", label: "Todas" },
]

/** Inicio del día local: una producción con fecha anterior y sin cerrar está "por cerrar", no "próxima". */
function startOfDay(now: number) {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

function dateOf(p: Production): string | null {
  return p.show?.scheduledDate ?? p.event?.eventDate ?? null
}

/** Sin cerrar y con la fecha ya pasada: hay que confirmar si se celebró y cerrarla. */
function isOverdue(p: Production, now: number): boolean {
  if (isClosed(p)) return false
  const d = dateOf(p)
  if (!d) return false
  const t = new Date(d).getTime()
  // Un show en directo que empezó anoche sigue en curso: se le da 36 h antes de pedir que se cierre.
  if (effectiveStatus(p) === "EN_EJECUCION") return t < now - 36 * 3600_000
  return t < startOfDay(now)
}

function formatDate(iso: string | null): string {
  if (!iso) return "Sin fecha"
  try {
    return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
  } catch {
    return iso
  }
}

// ── Alertas y acción primaria ────────────────────────────────────────────────

function getAlerts(p: Production, now: number): string[] {
  const { show, event } = p
  const alerts: string[] = []
  const status = effectiveStatus(p)

  if (show?.status === "OPCION_HOLD" && show.holdWindow) {
    const ms = new Date(show.holdWindow.expiresAt).getTime() - now
    if (show.holdWindow.expired || ms <= 0) alerts.push("Opción caducada")
    else if (ms < 24 * 3600_000) alerts.push(`Opción caduca en ${Math.max(1, Math.round(ms / 3600_000))} h`)
  }
  if (isOverdue(p, now)) alerts.push("Fecha pasada · ¿se celebró?")
  if (show && !CLOSED.includes(status) && !show.venueBooking && !isOverdue(p, now)) alerts.push("Sin recinto")
  if (show && !isOverdue(p, now) && ["BORRADOR", "OPCION_HOLD", "CONFIRMADO"].includes(show.status) && !event && !show.linkedMarketplaceEventId) {
    alerts.push("Sin ficha pública")
  }
  if (show?.status === "FINALIZADO") alerts.push("Pendiente de liquidar")
  if (show?.status === "EN_VENTA" && event && event.totalCapacity > 0) {
    const daysLeft = (new Date(event.eventDate).getTime() - now) / 86_400_000
    const fill = (event.ticketsSold / event.totalCapacity) * 100
    if (daysLeft >= 0 && daysLeft <= 14 && fill < 30) alerts.push(`Venta floja · ${Math.round(fill)}%`)
  }
  return alerts
}

function primaryAction(p: Production, overdue = false): { label: string; href: string } {
  const { show, event } = p
  if (!show) return { label: "Ver ficha", href: `/events/${event?.id}` }
  const href = `/promoter/shows/${show.id}`
  const hasListing = !!event || !!show.linkedMarketplaceEventId
  if (overdue) return { label: "Revisar y cerrar", href }
  switch (show.status) {
    case "BORRADOR": return { label: !show.venueBooking || !hasListing ? "Completar" : "Confirmar", href }
    case "OPCION_HOLD": return { label: "Confirmar", href }
    case "CONFIRMADO": return { label: hasListing ? "Abrir venta" : "Completar ficha", href }
    case "EN_VENTA": return { label: "Gestionar venta", href }
    case "EN_EJECUCION": return { label: "Gestionar directo", href }
    case "FINALIZADO": return { label: "Liquidar", href }
    default: return { label: "Ver producción", href }
  }
}

// ── Página ───────────────────────────────────────────────────────────────────

export default function ProductionsPage() {
  const [shows, setShows] = useState<ShowResponse[]>([])
  const [events, setEvents] = useState<PromoterEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [segment, setSegment] = useState<Segment>("proximas")
  const [stageFilter, setStageFilter] = useState<ShowStatus | "all">("all")
  const [onlyAttention, setOnlyAttention] = useState(false)
  const [search, setSearch] = useState("")
  const [weekOnly, setWeekOnly] = useState(false)
  const [now] = useState(() => Date.now())

  const fetchAll = useCallback(() => (
    Promise.all([getShows(), getPromoterEvents()])
      .then(([s, e]) => { setShows(s); setEvents(e); setError(null) })
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar las producciones"))
      .finally(() => setLoading(false))
  ), [])

  function retry() {
    setLoading(true)
    fetchAll()
  }

  useEffect(() => { fetchAll() }, [fetchAll])

  const productions = useMemo<Production[]>(() => {
    const eventsByShowId = new Map(events.filter((e) => e.showId).map((e) => [e.showId as string, e]))
    const matchedEventIds = new Set<string>()

    const fromShows: Production[] = shows.map((show) => {
      const event =
        eventsByShowId.get(show.id) ??
        (show.linkedMarketplaceEventId ? events.find((e) => e.id === show.linkedMarketplaceEventId) : undefined) ??
        null
      if (event) matchedEventIds.add(event.id)
      return { key: show.id, show, event }
    })

    const orphanEvents: Production[] = events
      .filter((e) => !matchedEventIds.has(e.id))
      .map((event) => ({ key: event.id, show: null, event }))

    return [...fromShows, ...orphanEvents]
  }, [shows, events])

  const alertsByKey = useMemo(
    () => new Map(productions.map((p) => [p.key, getAlerts(p, now)])),
    [productions, now],
  )

  const counts = useMemo(() => ({
    proximas: productions.filter((p) => !isClosed(p) && !isOverdue(p, now)).length,
    venta: productions.filter((p) => isOnSale(p) && !isOverdue(p, now)).length,
    porcerrar: productions.filter((p) => isOverdue(p, now)).length,
    pasadas: productions.filter(isClosed).length,
    todas: productions.length,
  }), [productions, now])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = productions.filter((p) => {
      if (segment === "proximas" && (isClosed(p) || isOverdue(p, now))) return false
      if (segment === "venta" && (!isOnSale(p) || isOverdue(p, now))) return false
      if (segment === "porcerrar" && !isOverdue(p, now)) return false
      if (segment === "pasadas" && !isClosed(p)) return false
      if (stageFilter !== "all" && effectiveStatus(p) !== stageFilter) return false
      if (onlyAttention && (alertsByKey.get(p.key)?.length ?? 0) === 0) return false
      if (weekOnly) {
        const d = dateOf(p)
        const t = d ? new Date(d).getTime() : NaN
        if (!(t >= startOfDay(now) && t <= now + 7 * 86_400_000)) return false
      }
      if (q) {
        const hay = [
          p.show?.name, p.event?.title, p.event?.venue, p.event?.city,
          p.show?.venueBooking?.venueName, p.show?.venueBooking?.city,
        ].filter(Boolean).join(" ").toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    const time = (p: Production) => {
      const d = dateOf(p)
      return d ? new Date(d).getTime() : Number.POSITIVE_INFINITY
    }
    // Próximas: la más cercana primero. Por cerrar y cerradas: la más reciente primero.
    const recentFirst = (a: Production, b: Production) => {
      const ta = time(a), tb = time(b)
      return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0)
    }
    const upcoming = list.filter((p) => !isClosed(p) && !isOverdue(p, now)).sort((a, b) => time(a) - time(b))
    const overdue = list.filter((p) => isOverdue(p, now)).sort(recentFirst)
    const closed = list.filter(isClosed).sort(recentFirst)
    return [...upcoming, ...overdue, ...closed]
  }, [productions, segment, stageFilter, onlyAttention, search, alertsByKey, now, weekOnly])

  // Cifras de cartera
  const kpis = useMemo(() => {
    const open = productions.filter((p) => !isClosed(p) && !isOverdue(p, now))
    const next30 = open.filter((p) => {
      const d = dateOf(p)
      if (!d) return false
      const t = new Date(d).getTime()
      return t >= now && t <= now + 30 * 86_400_000
    }).length
    const sale = productions.filter((p) => isOnSale(p) && p.event)
    const sold = sale.reduce((a, p) => a + (p.event?.ticketsSold ?? 0), 0)
    const cap = sale.reduce((a, p) => a + (p.event?.totalCapacity ?? 0), 0)
    const revenue = productions.reduce((a, p) => a + (p.event?.revenue ?? 0), 0)
    const attention = productions.filter((p) => (alertsByKey.get(p.key)?.length ?? 0) > 0).length
    return { next30, sold, cap, revenue, attention }
  }, [productions, alertsByKey, now])

  function resetFilters() {
    setSearch(""); setStageFilter("all"); setOnlyAttention(false); setWeekOnly(false); setSegment("todas")
  }

  return (
    <PromoterPage>
      <EditorialPageTitle
        eyebrow="Panel de promotora"
        title="Producciones"
        help={<HelpTip term="opcion" />}
        description="Cada concierto, de la primera idea a la liquidación. Una acción principal por tarjeta."
        action={
          <Link
            href="/promoter/new-event?new=1"
            onClick={() => { try { localStorage.removeItem(SHOW_DRAFT_STORAGE_KEY) } catch { /* localStorage no disponible */ } }}
            className={EDITORIAL_BTN_INVERSE}
          >
            + Nueva producción
          </Link>
        }
      />

      {/* Pulso de la cartera */}
      <section className="mb-8 grid grid-cols-2 gap-px border border-black bg-black lg:grid-cols-4">
        <Kpi label="Próximos 30 días" value={loading ? "—" : String(kpis.next30)} hint="producciones con fecha" />
        <Kpi
          label="Entradas vendidas"
          value={loading ? "—" : kpis.sold.toLocaleString("es-ES")}
          hint={kpis.cap > 0 ? `${Math.round((kpis.sold / kpis.cap) * 100)}% de ${kpis.cap.toLocaleString("es-ES")}` : "sin venta abierta"}
        />
        <Kpi label="Recaudación" value={loading ? "—" : `${kpis.revenue.toLocaleString("es-ES")}€`} hint="todas las fichas" />
        <Kpi
          label="Requieren atención"
          value={loading ? "—" : String(kpis.attention)}
          hint={onlyAttention ? "filtrando · quitar" : "pulsa para filtrar"}
          alert={kpis.attention > 0}
          onClick={kpis.attention > 0 || onlyAttention ? () => { setOnlyAttention((v) => !v); setSegment("todas") } : undefined}
        />
      </section>

      <SavedViews<ProductionsView>
        storageKey="productions"
        builtIn={PRODUCTIONS_VIEWS}
        current={{ segment, stage: stageFilter, attention: onlyAttention, search, week: weekOnly }}
        defaultState={PRODUCTIONS_DEFAULT}
        onApply={(v) => { setSegment(v.segment); setStageFilter(v.stage); setOnlyAttention(v.attention); setSearch(v.search); setWeekOnly(v.week) }}
      />

      {/* Búsqueda y filtros */}
      <div className="mb-6 space-y-3">
        <div className="flex items-center gap-2 border border-black bg-white px-3 py-2 focus-within:bg-[#F4F1EA]">
          <Search className="h-4 w-4 shrink-0 text-black" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="BUSCAR POR NOMBRE, SALA O CIUDAD…"
            className="flex-1 bg-transparent font-mono text-sm uppercase tracking-widest text-black outline-none placeholder:text-black/55"
          />
          {search && (
            <button onClick={() => setSearch("")} aria-label="Limpiar búsqueda" className="font-mono text-xs font-bold text-black/65 hover:text-[#FF3B00]">
              [ X ]
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {SEGMENTS.map((s) => (
              <button key={s.id} onClick={() => setSegment(s.id)} className={editorialTabClass(segment === s.id)}>
                {s.label} · {counts[s.id]}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            Etapa
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as ShowStatus | "all")}
              className="border border-black bg-white px-2 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black outline-none"
            >
              <option value="all">Todas</option>
              {[...STAGES.map((s) => s.status), "CANCELADO" as ShowStatus].map((s) => (
                <option key={s} value={s}>{STAGE_LABEL[s]}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-36" />
          <SkeletonBlock className="h-36" />
        </div>
      ) : error ? (
        <div className="border border-[#FF3B00] bg-white px-6 py-12 text-center">
          <p className="font-mono text-sm font-bold uppercase tracking-widest text-[#FF3B00]">[ ! ] No se pudieron cargar las producciones</p>
          <p className="mx-auto mt-2 max-w-sm font-mono text-xs text-black/65">{error}</p>
          <button onClick={retry} className={`mt-4 ${EDITORIAL_BTN}`}>Reintentar</button>
        </div>
      ) : productions.length === 0 ? (
        <EmptyBlock
          title="Aún no tienes producciones"
          description="Una producción es un concierto, de la primera idea a la liquidación."
          action={{ label: "Crear la primera producción", href: "/promoter/new-event?new=1" }}
        />
      ) : filtered.length === 0 ? (
        <div className="border border-black bg-white px-6 py-12 text-center">
          <p className="font-mono text-sm font-bold uppercase tracking-widest text-black">Ningún resultado con estos filtros</p>
          <button onClick={resetFilters} className={`mt-4 ${EDITORIAL_BTN}`}>Ver todas</button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => (
            <ProductionCard key={p.key} production={p} alerts={alertsByKey.get(p.key) ?? []} now={now} onChanged={fetchAll} />
          ))}
        </div>
      )}
    </PromoterPage>
  )
}

function Kpi({
  label, value, hint, alert, onClick,
}: { label: string; value: string; hint: string; alert?: boolean; onClick?: () => void }) {
  const body = (
    <>
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">{label}</p>
      <p className={`mt-1 font-sans text-3xl font-black leading-none ${alert ? "text-[#FF3B00]" : "text-black"}`}>{value}</p>
      <p className="mt-1.5 truncate font-mono text-[11px] uppercase tracking-widest text-black/65">{hint}</p>
    </>
  )
  return onClick ? (
    <button onClick={onClick} className="bg-white p-4 text-left transition-colors hover:bg-[#F4F1EA]">{body}</button>
  ) : (
    <div className="bg-white p-4">{body}</div>
  )
}

// ── Tarjeta de producción ────────────────────────────────────────────────────

function StageRail({ status }: { status: ShowStatus }) {
  if (status === "CANCELADO") {
    return <span className="inline-block border border-[#FF3B00] bg-[#FF3B00] px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black">Cancelado</span>
  }
  const idx = STAGES.findIndex((s) => s.status === status)
  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-0.5" aria-hidden>
        {STAGES.map((s, i) => (
          <span key={s.status} className={`h-1.5 w-5 border border-black ${i <= idx ? "bg-black" : "bg-white"}`} />
        ))}
      </div>
      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black">
        {STAGE_LABEL[status]} <span className="text-black/60">{idx + 1}/{STAGES.length}</span>
      </span>
    </div>
  )
}

function ProductionCard({ production, alerts, now, onChanged }: { production: Production; alerts: string[]; now: number; onChanged: () => void }) {
  const { show } = production
  const router = useRouter()
  const [event, setEvent] = useState(production.event)
  const [menuOpen, setMenuOpen] = useState(false)
  const [showFlashModal, setShowFlashModal] = useState(false)
  const [showDuplicateModal, setShowDuplicateModal] = useState(false)
  const [duplicateError, setDuplicateError] = useState<string | null>(null)

  async function discard() {
    if (!show) return
    if (!window.confirm(`¿Descartar «${show.name || "esta producción"}»? Pasará a «Cancelada» y dejará de aparecer entre las próximas.`)) return
    try {
      await cancelShow(show.id)
      toast.success("Producción descartada.")
      onChanged()
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo descartar la producción."))
    }
  }

  const status = effectiveStatus({ ...production, event })
  const title = show?.name ?? event?.title ?? "Sin nombre"
  const date = dateOf(production)
  const venue = show?.venueBooking?.venueName ?? event?.venue ?? event?.city ?? null
  const capacity = show?.venueBooking?.confirmedCapacity ?? event?.totalCapacity ?? null
  const fillPct = event && event.totalCapacity > 0 ? (event.ticketsSold / event.totalCapacity) * 100 : 0
  const eventIsFinished = event?.status === "COMPLETED" || event?.status === "CANCELLED"
  const showSales = !!event && ["EN_VENTA", "EN_EJECUCION", "FINALIZADO", "LIQUIDADO"].includes(status)
  const action = primaryAction({ ...production, event }, isOverdue({ ...production, event }, now))
  const daysTo = date ? Math.ceil((new Date(date).getTime() - now) / 86_400_000) : null
  const countdown =
    daysTo == null || CLOSED.includes(status) ? null : daysTo < 0 ? "Fecha pasada · por cerrar" : daysTo === 0 ? "Hoy" : daysTo === 1 ? "Mañana" : `En ${daysTo} días`

  return (
    <>
      {showFlashModal && event && (
        <FlashDealModal
          event={event}
          onClose={() => setShowFlashModal(false)}
          onSaved={(updated) => { setEvent(updated); setShowFlashModal(false) }}
        />
      )}
      {showDuplicateModal && show && (
        <DuplicateShowModal
          defaultName={`${show.name} (copia)`}
          onClose={() => setShowDuplicateModal(false)}
          onConfirm={async (name) => {
            setDuplicateError(null)
            try {
              const created = await duplicateShow(show.id, { name })
              setShowDuplicateModal(false)
              router.push(`/promoter/shows/${created.id}`)
            } catch (e) {
              setDuplicateError(e instanceof Error ? e.message : "Error al duplicar el show")
            }
          }}
        />
      )}
      <article className={`border bg-white transition-colors hover:bg-[#F4F1EA] ${alerts.length > 0 ? "border-black border-l-4 border-l-[#FF3B00]" : "border-black"}`}>
        <div className="flex">
          <div className="relative hidden w-28 shrink-0 border-r border-black bg-black/5 sm:block">
            {event?.coverImageUrl ? (
              <Image src={event.coverImageUrl} alt={title} fill sizes="112px" className="object-cover grayscale" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Rocket className="h-6 w-6 text-black/55" />
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate font-sans text-lg font-black uppercase leading-tight tracking-tight text-black">{title}</h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-widest text-black/70">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3 w-3 text-black" />
                    <span className="font-semibold">{formatDate(date)}</span>
                    {countdown && <span className="text-black/60">· {countdown}</span>}
                  </span>
                  {venue && (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-3 w-3 text-black" />
                      <span className="font-semibold">{venue}</span>
                    </span>
                  )}
                  {capacity != null && (
                    <span className="flex items-center gap-1.5">
                      <Users className="h-3 w-3 text-black" />
                      <span className="font-semibold">{capacity.toLocaleString("es-ES")} pax</span>
                    </span>
                  )}
                  {event && <span className="font-semibold">{event.price}€</span>}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link href={action.href} className={EDITORIAL_BTN_INVERSE}>
                  {action.label} →
                </Link>
                <div className="relative">
                  <button
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-label="Más acciones"
                    aria-expanded={menuOpen}
                    className={`${EDITORIAL_BTN} px-3`}
                  >
                    [ … ]
                  </button>
                  {menuOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                      <ul className="absolute right-0 z-20 mt-1 w-48 border-2 border-black bg-white">
                        {show && (
                          <li>
                            <MenuLink href={`/promoter/shows/${show.id}`}>Gestionar producción</MenuLink>
                          </li>
                        )}
                        {show && (
                          <li>
                            <button
                              onClick={() => { setMenuOpen(false); setShowDuplicateModal(true) }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left font-mono text-[11px] font-bold uppercase tracking-widest text-black hover:bg-black hover:text-white"
                            >
                              <Copy className="h-3 w-3" /> Duplicar
                            </button>
                          </li>
                        )}
                        {show && ["BORRADOR", "OPCION_HOLD", "CONFIRMADO", "EN_VENTA"].includes(show.status) && (
                          <li>
                            <button
                              onClick={() => { setMenuOpen(false); void discard() }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00] hover:bg-[#FF3B00] hover:text-black"
                            >
                              Descartar
                            </button>
                          </li>
                        )}
                        {event && <li><MenuLink href={`/events/${event.id}`}>Ver ficha pública</MenuLink></li>}
                        {event && <li><MenuLink href={`/promoter/events/${event.id}/quote`}>Cotización</MenuLink></li>}
                        {event && !eventIsFinished && (
                          <li>
                            <button
                              onClick={() => { setMenuOpen(false); setShowFlashModal(true) }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left font-mono text-[11px] font-bold uppercase tracking-widest text-black hover:bg-black hover:text-white"
                            >
                              <Zap className={`h-3 w-3 ${event.flashDealEnabled ? "text-[#FF3B00]" : ""}`} />
                              Flash Deal{event.flashDealEnabled ? " · activo" : ""}
                            </button>
                          </li>
                        )}
                      </ul>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <StageRail status={status} />
              {event && (
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                  {EVENT_STATUS_LABEL[event.status] ?? event.status}
                </span>
              )}
              {alerts.map((a) => (
                <span key={a} className="inline-flex items-center gap-1 border border-[#FF3B00] bg-white px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00]">
                  <AlertTriangle className="h-3 w-3" />
                  {a}
                </span>
              ))}
            </div>

            {showSales && event && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <div className="min-w-[200px] flex-1">
                  <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-widest">
                    <span className="text-black/65">
                      {event.ticketsSold.toLocaleString("es-ES")} / {event.totalCapacity.toLocaleString("es-ES")} entradas
                    </span>
                    <span className="text-black">{Math.round(fillPct)}%</span>
                  </div>
                  <div className="relative mt-1 h-1.5 w-full overflow-hidden border border-black bg-white">
                    <div className="absolute inset-y-0 left-0 bg-black transition-all" style={{ width: `${Math.min(100, fillPct)}%` }} />
                  </div>
                </div>
                <p className="font-mono text-sm font-black text-black">{event.revenue.toLocaleString("es-ES")}€</p>
                {["FINALIZADO", "LIQUIDADO"].includes(status) && event.avgRating > 0 && (
                  <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black">★ {event.avgRating.toFixed(1)} / 5</p>
                )}
              </div>
            )}

            {duplicateError && <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00]">[ ! ] {duplicateError}</p>}
          </div>
        </div>
      </article>
    </>
  )
}

function MenuLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="block px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black hover:bg-black hover:text-white">
      {children}
    </Link>
  )
}

// ── Flash Deal Modal ──────────────────────────────────────────────────────────

function FlashDealModal({
  event,
  onClose,
  onSaved,
}: {
  event: PromoterEvent
  onClose: () => void
  onSaved: (updated: PromoterEvent) => void
}) {
  const [enabled, setEnabled] = useState(event.flashDealEnabled ?? false)
  const [hours, setHours] = useState(String(event.flashDealHoursThreshold ?? ""))
  const [percent, setPercent] = useState(String(event.flashDealDiscountPercent ?? ""))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isValid =
    !enabled ||
    (hours.trim().length > 0 &&
      parseInt(hours) >= 1 &&
      percent.trim().length > 0 &&
      parseInt(percent) >= 1 &&
      parseInt(percent) <= 99)

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      await updateFlashDeal(event.id, {
        flashDealEnabled: enabled,
        flashDealHoursThreshold: enabled ? parseInt(hours) : null,
        flashDealDiscountPercent: enabled ? parseInt(percent) : null,
      })
      onSaved({
        ...event,
        flashDealEnabled: enabled,
        flashDealHoursThreshold: enabled ? parseInt(hours) : null,
        flashDealDiscountPercent: enabled ? parseInt(percent) : null,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al guardar")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-md border-2 border-black bg-white p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-black" />
            <h2 className="font-sans text-xl font-black uppercase tracking-tight text-black">Flash Deal</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center border-2 border-black transition-colors hover:bg-black hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 truncate font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">{event.title}</p>

        <div className="mt-5 flex items-center justify-between border border-black bg-[#F4F1EA] p-4">
          <div>
            <p className="text-sm font-bold text-black">Activar Flash Deal</p>
            <p className="font-mono text-[11px] uppercase tracking-widest text-black/65">Descuento automático antes del evento</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEnabled(false)}
              className={editorialTabClass(!enabled)}
            >
              No
            </button>
            <button
              type="button"
              onClick={() => setEnabled(true)}
              className={editorialTabClass(enabled)}
            >
              Sí
            </button>
          </div>
        </div>

        {enabled && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Horas antes del evento</label>
              <div className="mt-1.5 flex items-center gap-2 border border-black bg-white p-3 focus-within:bg-[#F4F1EA]">
                <Clock className="h-4 w-4 text-black" />
                <input
                  type="number"
                  min="1"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  placeholder="48"
                  className="flex-1 bg-transparent text-lg font-black text-black placeholder:text-black/55 focus:outline-none"
                />
                <span className="font-mono text-sm font-bold text-black/65">h</span>
              </div>
            </div>
            <div>
              <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Descuento</label>
              <div className="mt-1.5 flex items-center gap-2 border border-black bg-white p-3 focus-within:bg-[#F4F1EA]">
                <Tag className="h-4 w-4 text-black" />
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={percent}
                  onChange={(e) => setPercent(e.target.value)}
                  placeholder="20"
                  className="flex-1 bg-transparent text-lg font-black text-black placeholder:text-black/55 focus:outline-none"
                />
                <span className="font-mono text-sm font-bold text-black/65">%</span>
              </div>
            </div>

            {event.price > 0 && percent && (
              <div className="col-span-full border border-black/20 bg-[#F4F1EA] px-4 py-3">
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Precio resultante</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-black text-black">
                    {(event.price * (1 - parseInt(percent) / 100)).toFixed(2)}€
                  </span>
                  <span className="font-mono text-sm text-black/60 line-through">{event.price.toFixed(2)}€</span>
                </div>
              </div>
            )}
          </div>
        )}

        {error && <p className={`mt-4 text-center text-xs font-bold ${statusClasses("error").text}`}>{error}</p>}

        <div className="mt-6 flex gap-3">
          <button
            onClick={onClose}
            className={`flex-1 ${EDITORIAL_BTN}`}
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={!isValid || saving}
            className={`flex-1 ${EDITORIAL_BTN_INVERSE}`}
          >
            {saving ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  )
}
