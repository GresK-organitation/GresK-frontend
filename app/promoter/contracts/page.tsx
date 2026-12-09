"use client"

import { SendDialog } from "@/components/promoter/sharing/send-dialog"
import { ShareDialog } from "@/components/promoter/sharing/share-dialog"
import { SignDialog } from "@/components/promoter/sharing/sign-dialog"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
} from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import { SavedViews, type SavedView } from "@/components/promoter/saved-views"
import { ShowChip } from "@/components/promoter/show-chip"
import { ShowFilterSelect, matchesShowFilter, type ShowFilter } from "@/components/promoter/show-filter-select"
import {
  AttentionStrip,
  FILTER_FIELD,
  ListToolbar,
  RowMenu,
  normalize,
  type AttentionItem,
  type RowAction,
} from "@/components/promoter/list-toolbar"
import { useShowNames } from "@/lib/hooks/use-show-names"
import { CONTRACT_STATUS_LABEL, CONTRACT_STATUS_STYLE, contractStage, type ContractStage } from "@/lib/contract-status-styles"
import { errorMessage, loadFailed, toast } from "@/lib/toast"
import { getMyArtists } from "@/lib/api/artist"
import { getContractInstallments } from "@/lib/api/finance"
import {
  getContracts,
  archiveContract,
  cancelContract,
  cloneContract,
  downloadContractPdf,
  isShareable,
  type ContractSummaryResponse,
  type ContractType,
} from "@/lib/api/contracts"

// ── Helpers ───────────────────────────────────────────────────────────────────

const DAY_MS = 86_400_000
/** Días esperando firma a partir de los cuales se avisa. */
const WAITING_DAYS = 7
/** Antelación con la que se avisa de una actuación sin contrato firmado. */
const UPCOMING_DAYS = 30

function formatDate(iso: string) {
  return new Date(iso.length === 10 ? `${iso}T00:00:00` : iso)
    .toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
}

function formatCurrency(amount: number, currency: string | null) {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: currency ?? "EUR", maximumFractionDigits: 0 }).format(amount)
}

const TYPE_LABEL: Record<ContractType, string> = {
  PERFORMANCE: "Actuación",
  REPRESENTATION: "Representación",
  TICKETING: "Ticketing",
  PRIVATE_FESTIVAL: "Festival privado",
}

type Tab = "all" | Exclude<ContractStage, "closed">

/** Filtros de la lista, tal como se guardan en las vistas. */
interface ContractsView { tab: Tab; type: "all" | ContractType; show: ShowFilter; closed: boolean }
const DEFAULT_VIEW: ContractsView = { tab: "all", type: "all", show: "ALL", closed: false }
const BUILT_IN_VIEWS: SavedView<ContractsView>[] = [
  { id: "unassigned", label: "Sin asignar", state: { ...DEFAULT_VIEW, show: "UNASSIGNED" } },
]

/** Vencimientos pasados y sin pagar de los contratos firmados. */
interface OverduePayment { contractId: string; count: number; oldest: string }

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ContractsPage() {
  const router = useRouter()
  const showNames = useShowNames()

  const [contracts, setContracts] = useState<ContractSummaryResponse[]>([])
  const [artistNames, setArtistNames] = useState<Map<string, string>>(new Map())
  const [overdue, setOverdue] = useState<OverduePayment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [view, setView] = useState<ContractsView>(DEFAULT_VIEW)
  const [query, setQuery] = useState("")

  const [busyId, setBusyId] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ kind: "send" | "share" | "sign"; contract: ContractSummaryResponse } | null>(null)

  useEffect(() => {
    getContracts()
      .then((list) => {
        setContracts(list)
        void loadOverdue(list)
      })
      .catch(() => setError("No se pudieron cargar los contratos"))
      .finally(() => setLoading(false))
    getMyArtists()
      .then((artists) => setArtistNames(new Map(artists.map((a) => [a.id, a.name]))))
      .catch(loadFailed("los artistas"))
  }, [])

  async function loadOverdue(list: ContractSummaryResponse[]) {
    const today = new Date().toLocaleDateString("en-CA") // AAAA-MM-DD en hora local
    const found = await Promise.all(
      list
        .filter((c) => c.status === "SIGNED")
        .map(async (c) => {
          const rows = await getContractInstallments(c.id).catch(() => [])
          const late = rows.filter((i) => i.status === "PENDING" && i.dueDate < today).map((i) => i.dueDate).sort()
          return late.length ? { contractId: c.id, count: late.length, oldest: late[0] } : null
        }),
    )
    setOverdue(found.filter((x): x is OverduePayment => x !== null))
  }

  /** Nombre legible: con quién · para qué producción · cuándo. */
  function titleOf(c: ContractSummaryResponse) {
    const who = (c.linkedArtistId && artistNames.get(c.linkedArtistId)) || c.partyBName || "Sin contraparte"
    const production = c.linkedShowId ? showNames?.get(c.linkedShowId) : undefined
    return [who, production, c.perfEventDate && formatDate(c.perfEventDate)].filter(Boolean).join(" · ")
  }

  // ── Acciones ────────────────────────────────────────────────────────────────

  async function run(id: string, action: () => Promise<void>, failure: string) {
    setBusyId(id)
    try {
      await action()
    } catch (e) {
      toast.error(errorMessage(e, failure))
    } finally {
      setBusyId(null)
    }
  }

  function transition(id: string, call: typeof archiveContract, failure: string) {
    return run(id, async () => {
      const updated = await call(id)
      setContracts((prev) => prev.map((c) => (c.id === id ? { ...c, status: updated.status, updatedAt: updated.updatedAt } : c)))
    }, failure)
  }

  function actionsFor(c: ContractSummaryResponse): RowAction[] {
    const stage = contractStage(c.status)
    const actions: RowAction[] = [
      { label: stage === "draft" ? "Editar" : "Abrir", onSelect: () => router.push(`/promoter/contracts/${c.id}`) },
    ]
    if (stage === "pending" || stage === "signed") {
      actions.push({ label: "Enviar por email", onSelect: () => setDialog({ kind: "send", contract: c }) })
    }
    if (stage !== "closed") {
      actions.push({
        label: "Enlace público",
        disabled: !isShareable(c.status),
        hint: "Márcalo antes como enviado",
        onSelect: () => setDialog({ kind: "share", contract: c }),
      })
    }
    actions.push(
      {
        label: "Descargar PDF",
        onSelect: () => void run(c.id, () => downloadContractPdf(c.id, c.referenceNumber), "No se pudo descargar el PDF"),
      },
      {
        label: "Duplicar",
        onSelect: () => void run(c.id, async () => {
          const copy = await cloneContract(c.id)
          router.push(`/promoter/contracts/${copy.id}`)
        }, "No se pudo duplicar el contrato"),
      },
    )
    if (stage === "signed") {
      actions.push({ label: "Archivar", onSelect: () => void transition(c.id, archiveContract, "No se pudo archivar el contrato") })
    }
    if (stage === "draft" || stage === "pending") {
      actions.push({
        label: "Cancelar contrato",
        onSelect: () => {
          if (!window.confirm(`¿Cancelar ${c.referenceNumber}? No se puede deshacer.`)) return
          void transition(c.id, cancelContract, "No se pudo cancelar el contrato")
        },
      })
    }
    return actions
  }

  // ── Datos derivados ─────────────────────────────────────────────────────────

  const attention = useMemo<AttentionItem[]>(() => {
    const today = new Date(new Date().toDateString()).getTime()
    const upcoming: AttentionItem[] = []
    const waiting: AttentionItem[] = []
    for (const c of contracts) {
      const stage = contractStage(c.status)
      if (stage !== "draft" && stage !== "pending") continue
      const href = `/promoter/contracts/${c.id}`
      const daysToShow = c.perfEventDate
        ? Math.round((new Date(`${c.perfEventDate}T00:00:00`).getTime() - today) / DAY_MS)
        : null
      if (daysToShow !== null && daysToShow >= 0 && daysToShow <= UPCOMING_DAYS) {
        upcoming.push({
          id: `show-${c.id}`,
          title: titleOf(c),
          detail: `${daysToShow === 0 ? "Actúa hoy" : `Actúa en ${daysToShow} día${daysToShow === 1 ? "" : "s"}`} y el contrato no está firmado`,
          href,
          cta: "Revisar",
        })
        continue
      }
      const waited = Math.floor((Date.now() - new Date(c.updatedAt).getTime()) / DAY_MS)
      if (stage === "pending" && waited >= WAITING_DAYS) {
        waiting.push({ id: `wait-${c.id}`, title: titleOf(c), detail: `Esperando firma desde hace ${waited} días`, href, cta: "Revisar" })
      }
    }
    const late: AttentionItem[] = overdue.flatMap((p) => {
      const c = contracts.find((x) => x.id === p.contractId)
      return c
        ? [{
            id: `pay-${p.contractId}`,
            title: titleOf(c),
            detail: `${p.count} pago${p.count > 1 ? "s" : ""} vencido${p.count > 1 ? "s" : ""} desde el ${formatDate(p.oldest)}`,
            href: `/promoter/contracts/${p.contractId}?tab=payments`,
            cta: "Ver pagos",
          }]
        : []
    })
    return [...late, ...upcoming, ...waiting]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contracts, overdue, artistNames, showNames])

  /** Todo lo filtrado menos la pestaña: de aquí salen los contadores. */
  const matching = useMemo(() => {
    const q = normalize(query.trim())
    return contracts.filter((c) => {
      if (!view.closed && contractStage(c.status) === "closed") return false
      if (view.type !== "all" && c.type !== view.type) return false
      if (!matchesShowFilter(view.show, { showId: c.linkedShowId, linkStatus: c.linkStatus })) return false
      if (!q) return true
      return normalize(`${c.referenceNumber} ${c.partyBName ?? ""} ${titleOf(c)}`).includes(q)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contracts, query, view.closed, view.type, view.show, artistNames, showNames])

  const filtered = view.tab === "all" ? matching : matching.filter((c) => contractStage(c.status) === view.tab)
  const count = (stage: ContractStage) => matching.filter((c) => contractStage(c.status) === stage).length
  const activeFilters = Number(view.type !== "all") + Number(view.show !== "ALL") + Number(view.closed)

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <PromoterPage>
      <EditorialPageTitle
        eyebrow="Panel de promotora"
        title="Contratos"
        help={<HelpTip term="contrato" />}
        description="Acuerdos con artistas, agencias y empresas: prepáralos, haz seguimiento de la firma y de los pagos."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/promoter/contracts/library" className={EDITORIAL_BTN}>Biblioteca</Link>
            <Link href="/promoter/contracts/new" className={EDITORIAL_BTN_INVERSE}>+ Nuevo contrato</Link>
          </div>
        }
      />

      {loading && (
        <div className="space-y-4">
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
      )}

      {error && <EmptyBlock title={error} />}

      {!loading && !error && contracts.length === 0 && (
        <EmptyBlock
          title="Sin contratos"
          description="Un contrato deja por escrito fecha, caché y condiciones. Al crearlo tendrás puestas las cláusulas habituales."
          action={{ label: "+ Crear contrato", href: "/promoter/contracts/new" }}
        />
      )}

      {!loading && !error && contracts.length > 0 && (
        <>
          <AttentionStrip items={attention} />

          <ListToolbar<Tab>
            tabs={[
              { id: "all", label: "Todos", count: matching.length },
              { id: "draft", label: "Borrador", count: count("draft") },
              { id: "pending", label: "Pendiente de firma", count: count("pending") },
              { id: "signed", label: "Firmado", count: count("signed") },
            ]}
            tab={view.tab}
            onTab={(tab) => setView((v) => ({ ...v, tab }))}
            query={query}
            onQuery={setQuery}
            searchLabel="Buscar por artista, contraparte, producción o referencia"
            activeFilters={activeFilters}
            onClearFilters={() => setView((v) => ({ ...DEFAULT_VIEW, tab: v.tab }))}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                aria-label="Filtrar por tipo"
                value={view.type}
                onChange={(e) => setView((v) => ({ ...v, type: e.target.value as ContractsView["type"] }))}
                className={FILTER_FIELD}
              >
                <option value="all">Todos los tipos</option>
                {(Object.keys(TYPE_LABEL) as ContractType[]).map((t) => (
                  <option key={t} value={t}>{TYPE_LABEL[t]}</option>
                ))}
              </select>
              <ShowFilterSelect
                value={view.show}
                onChange={(show) => setView((v) => ({ ...v, show }))}
                names={showNames}
                className={FILTER_FIELD}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-black">
              <input
                type="checkbox"
                checked={view.closed}
                onChange={(e) => setView((v) => ({ ...v, closed: e.target.checked }))}
                className="accent-black"
              />
              Ver cerrados (archivados, cancelados y anulados)
            </label>
            <SavedViews<ContractsView>
              storageKey="contracts-v2"
              builtIn={BUILT_IN_VIEWS}
              current={view}
              defaultState={DEFAULT_VIEW}
              onApply={setView}
            />
          </ListToolbar>

          {filtered.length === 0 ? (
            <EmptyBlock title="Sin resultados" description="Ningún contrato coincide con la búsqueda o los filtros." />
          ) : (
            <ul className="space-y-3">
              {filtered.map((c) => {
                const stage = contractStage(c.status)
                const title = titleOf(c)
                return (
                  <li key={c.id} className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${EDITORIAL_CARD}`}>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className={CONTRACT_STATUS_STYLE[c.status]}>{CONTRACT_STATUS_LABEL[c.status]}</span>
                        <ShowChip showId={c.linkedShowId} linkStatus={c.linkStatus} names={showNames} />
                      </div>
                      <Link href={`/promoter/contracts/${c.id}`} className="block text-base font-black text-black hover:underline">
                        {title}
                      </Link>
                      <p className="mt-0.5 text-xs text-black/65">
                        {[c.referenceNumber, TYPE_LABEL[c.type], c.feeAmount != null && formatCurrency(c.feeAmount, c.feeCurrency)]
                          .filter(Boolean).join(" · ")}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {stage === "draft" && (
                        <Link href={`/promoter/contracts/${c.id}`} className={EDITORIAL_BTN_INVERSE}>Revisar</Link>
                      )}
                      {stage === "pending" && (
                        <button onClick={() => setDialog({ kind: "sign", contract: c })} disabled={busyId === c.id} className={EDITORIAL_BTN_INVERSE}>
                          Registrar firma
                        </button>
                      )}
                      {stage === "signed" && (
                        <Link href={`/promoter/contracts/${c.id}?tab=payments`} className={EDITORIAL_BTN}>Ver pagos</Link>
                      )}
                      {stage === "closed" && (
                        <Link href={`/promoter/contracts/${c.id}`} className={EDITORIAL_BTN}>Ver</Link>
                      )}
                      <RowMenu label={title} actions={actionsFor(c)} busy={busyId === c.id} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      {dialog?.kind === "send" && (
        <SendDialog
          kind="contract"
          id={dialog.contract.id}
          defaultSubject={`Contrato ${dialog.contract.referenceNumber} · ${titleOf(dialog.contract)}`.slice(0, 200)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "share" && <ShareDialog kind="contract" id={dialog.contract.id} onClose={() => setDialog(null)} />}
      {dialog?.kind === "sign" && (
        <SignDialog
          contractId={dialog.contract.id}
          onClose={() => setDialog(null)}
          onSigned={(updated) =>
            setContracts((prev) => prev.map((c) => (c.id === updated.id ? { ...c, status: updated.status, updatedAt: updated.updatedAt } : c)))}
        />
      )}
    </PromoterPage>
  )
}
