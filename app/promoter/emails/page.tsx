"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Mail, Search, RefreshCw, AlertTriangle, Clock, CheckCircle2, XCircle, Loader2 } from "lucide-react"
import { SavedViews, type SavedView } from "@/components/promoter/saved-views"
import { ShowChip } from "@/components/promoter/show-chip"
import { ShowFilterSelect, matchesShowFilter, type ShowFilter } from "@/components/promoter/show-filter-select"
import { useShowNames } from "@/hooks/use-show-names"
import { getPromoterEmails } from "@/lib/api/email"
import type { EmailResponse, EmailClassification, ProcessingStatus } from "@/lib/api/types/email"
import {
  EDITORIAL_BTN,
  EDITORIAL_CARD,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
} from "@/components/ui/editorial"

// ── Classification meta ──────────────────────────────────────────────────────

const CLASSIFICATION_META: Record<
  EmailClassification,
  { label: string; className: string }
> = {
  RIDER:        { label: "Rider",         className: "border-black text-black" },
  CACHE:        { label: "Caché",         className: "border-black text-black" },
  HORARIO:      { label: "Horario",       className: "border-black text-black" },
  CONTRATO:     { label: "Contrato",      className: "border-black text-black" },
  LOGISTICA:    { label: "Logística",     className: "border-black/60 text-black/70" },
  CONFIRMACION: { label: "Confirmación",  className: "border-black/60 text-black/70" },
  CAMBIO:       { label: "Cambio",        className: "border-black text-black" },
  LIQUIDACION:  { label: "Liquidación",   className: "border-black text-black" },
  FACTURA:      { label: "Factura",       className: "border-black text-black" },
  CONTINUATION: { label: "Hilo",          className: "border-black/40 text-black/65" },
  OTRO:         { label: "Otro",          className: "border-black/40 text-black/65" },
}

const STATUS_META: Record<
  ProcessingStatus,
  { label: string; icon: React.ReactNode; className: string }
> = {
  PENDING:     { label: "Pendiente",    icon: <Clock className="h-3 w-3" />,           className: "text-black/65" },
  PROCESSING:  { label: "Procesando",   icon: <Loader2 className="h-3 w-3 animate-spin" />, className: "text-black/60" },
  DONE:        { label: "Procesado",    icon: <CheckCircle2 className="h-3 w-3" />,    className: "text-black/60" },
  FAILED:      { label: "Error",        icon: <AlertTriangle className="h-3 w-3" />,   className: "text-[#c42e00]" },
  DEAD_LETTER: { label: "Sin procesar", icon: <XCircle className="h-3 w-3" />,         className: "text-[#c42e00]" },
}

const ALL_CLASSIFICATIONS: Array<EmailClassification | "ALL"> = [
  "ALL", "RIDER", "CACHE", "HORARIO", "CONTRATO", "LOGISTICA", "CONFIRMACION", "CAMBIO", "LIQUIDACION", "FACTURA", "OTRO",
]

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1)  return "ahora"
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h`
  return `${Math.floor(h / 24)}d`
}

// ── Page ─────────────────────────────────────────────────────────────────────

/** Combinación de filtros de la bandeja, para las vistas guardadas. */
interface EmailsView { cls: EmailClassification | "ALL"; status: ProcessingStatus | "ALL"; show: ShowFilter; search: string }
const EMAILS_DEFAULT: EmailsView = { cls: "ALL", status: "ALL", show: "ALL", search: "" }
const EMAILS_VIEWS: SavedView<EmailsView>[] = [
  { id: "unassigned", label: "Sin asignar", state: { ...EMAILS_DEFAULT, show: "UNASSIGNED" } },
  { id: "changes", label: "Cambios", state: { ...EMAILS_DEFAULT, cls: "CAMBIO" } },
  { id: "errors", label: "Con error", state: { ...EMAILS_DEFAULT, status: "FAILED" } },
]

export default function EmailInboxPage() {
  const router = useRouter()
  const [emails, setEmails]   = useState<EmailResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState("")
  const [classFilter, setClassFilter] = useState<EmailClassification | "ALL">("ALL")
  const [statusFilter, setStatusFilter] = useState<ProcessingStatus | "ALL">("ALL")
  const [refreshing, setRefreshing] = useState(false)

  async function load(showSpinner = true) {
    if (showSpinner) setLoading(true)
    else setRefreshing(true)
    try {
      const data = await getPromoterEmails()
      setEmails(data)
    } catch {
      // silently keep stale data on refresh failures
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => { load() }, [])

  const showNames = useShowNames()
  const [showFilter, setShowFilter] = useState<ShowFilter>("ALL")

  const filtered = emails.filter((e) => {
    if (classFilter !== "ALL" && e.classification !== classFilter) return false
    if (statusFilter !== "ALL" && e.processingStatus !== statusFilter) return false
    if (!matchesShowFilter(showFilter, e)) return false
    if (search) {
      const q = search.toLowerCase()
      return (
        e.subject.toLowerCase().includes(q) ||
        e.fromAddress.toLowerCase().includes(q) ||
        (e.fromName ?? "").toLowerCase().includes(q)
      )
    }
    return true
  })

  const failedCount = emails.filter(
    (e) => e.processingStatus === "FAILED" || e.processingStatus === "DEAD_LETTER",
  ).length
  const unlinkedCount = emails.filter((e) => (e.linkStatus ? e.linkStatus === "UNASSIGNED" : !e.eventId)).length

  return (
    <PromoterPage>
      <EditorialPageTitle
        eyebrow="Panel de promotora"
        title="Bandeja de entrada"
        action={
          <div className="flex items-center gap-2">
            <button onClick={() => load(false)} disabled={refreshing} className={EDITORIAL_BTN}>
              <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
              Actualizar
            </button>
            <Link href="/promoter/emails/settings" className={EDITORIAL_BTN}>
              Gmail
            </Link>
          </div>
        }
      />

      {/* KPI mini row */}
      <div className="mb-8 grid grid-cols-3 gap-4">
        <div className={`p-4 ${EDITORIAL_CARD}`}>
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Total</p>
          <p className="mt-1 font-sans text-3xl font-black text-black">{emails.length}</p>
        </div>
        <div className={`p-4 ${EDITORIAL_CARD}`}>
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Sin vincular</p>
          <p className="mt-1 font-sans text-3xl font-black text-black">{unlinkedCount}</p>
        </div>
        <div className={`border p-4 ${failedCount > 0 ? "border-[#FF3B00] bg-white" : "border-black bg-white"}`}>
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Con error</p>
          <p className={`mt-1 font-sans text-3xl font-black ${failedCount > 0 ? "text-[#c42e00]" : "text-black"}`}>{failedCount}</p>
        </div>
      </div>

      {/* Filters */}
      <SavedViews<EmailsView>
        storageKey="emails"
        builtIn={EMAILS_VIEWS}
        current={{ cls: classFilter, status: statusFilter, show: showFilter, search }}
        defaultState={EMAILS_DEFAULT}
        onApply={(v) => { setClassFilter(v.cls); setStatusFilter(v.status); setShowFilter(v.show); setSearch(v.search) }}
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="flex min-w-[180px] flex-1 items-center gap-2 border border-black bg-white px-3 py-2 focus-within:bg-[#F4F1EA]">
          <Search className="h-4 w-4 shrink-0 text-black" />
          <input
            aria-label="Buscar por asunto o remitente"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="BUSCAR POR ASUNTO O REMITENTE…"
            className="w-full bg-transparent font-mono text-xs uppercase tracking-widest text-black outline-none placeholder:text-black/60"
          />
        </div>

        {/* Classification filter */}
        <select
          aria-label="Categoría"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value as EmailClassification | "ALL")}
          className="cursor-pointer border border-black bg-white px-3 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black outline-none focus:bg-[#F4F1EA]"
        >
          <option value="ALL">Todas las categorías</option>
          {ALL_CLASSIFICATIONS.slice(1).map((c) => (
            <option key={c} value={c}>{CLASSIFICATION_META[c as EmailClassification].label}</option>
          ))}
        </select>

        {/* Status filter */}
        <select
          aria-label="Estado"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ProcessingStatus | "ALL")}
          className="cursor-pointer border border-black bg-white px-3 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black outline-none focus:bg-[#F4F1EA]"
        >
          <option value="ALL">Todos los estados</option>
          <option value="PENDING">Pendiente</option>
          <option value="DONE">Procesado</option>
          <option value="FAILED">Error</option>
          <option value="DEAD_LETTER">Sin procesar</option>
        </select>

        {/* Production filter */}
        <ShowFilterSelect
          value={showFilter}
          onChange={setShowFilter}
          names={showNames}
          className="cursor-pointer border border-black bg-white px-3 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black outline-none focus:bg-[#F4F1EA]"
        />
      </div>

      {/* Email list */}
      {loading ? (
        <div className="space-y-2">
          <SkeletonBlock className="h-20" />
          <SkeletonBlock className="h-20" />
          <SkeletonBlock className="h-20" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyBlock
          title={emails.length === 0 ? "No hay emails recibidos aún" : "No hay emails con esos filtros"}
          description={emails.length === 0 ? "Aquí llegan los correos con la etiqueta de Gmail que elijas en los ajustes de Gmail." : undefined}
        />
      ) : (
        <div className={`divide-y divide-black/15 overflow-hidden ${EDITORIAL_CARD}`}>
          {filtered.map((email) => {
            const cls = email.classification
              ? CLASSIFICATION_META[email.classification]
              : { label: "Sin clasificar", className: "border-dashed border-black/40 text-black/60" }
            const sta = STATUS_META[email.processingStatus]
            const isError = email.processingStatus === "FAILED" || email.processingStatus === "DEAD_LETTER"
            return (
              <button
                key={email.id}
                onClick={() => router.push(`/promoter/emails/${email.id}`)}
                className={`group flex w-full items-center gap-4 border-l-2 bg-white px-6 py-4 text-left transition-colors hover:bg-[#F4F1EA] ${isError ? "border-[#FF3B00]" : "border-transparent"}`}
              >
                {/* Icon */}
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center border ${isError ? "border-[#FF3B00] text-[#c42e00]" : "border-black text-black"}`}>
                  <Mail className="h-4 w-4" />
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 flex items-center gap-2">
                    <span className="truncate font-sans text-sm font-black uppercase tracking-tight text-black">
                      {email.fromName ?? email.fromAddress}
                    </span>
                    <span className={`shrink-0 border px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-widest ${cls.className}`}>
                      {cls.label}
                    </span>
                    <ShowChip showId={email.showId} linkStatus={email.linkStatus} names={showNames} asLink={false} />
                  </div>
                  <p className="truncate text-sm font-medium text-black/80">{email.subject}</p>
                  <div className={`mt-1 flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest ${sta.className}`}>
                    {sta.icon}
                    <span>{sta.label}</span>
                    {email.classificationConfidence != null && email.classificationConfidence < 0.85 && (
                      <span className="text-black/65">
                        · confianza {Math.round(email.classificationConfidence * 100)}%
                      </span>
                    )}
                  </div>
                </div>

                {/* Time + arrow */}
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-xs text-black/65">{formatRelativeTime(email.receivedAt)}</span>
                  <span className="font-mono text-xs font-bold text-black group-hover:text-[#c42e00]">-&gt;</span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </PromoterPage>
  )
}
