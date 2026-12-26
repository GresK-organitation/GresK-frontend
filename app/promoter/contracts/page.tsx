"use client"

import { SendDialog } from "@/components/promoter/sharing/send-dialog"
import { ShareDialog } from "@/components/promoter/sharing/share-dialog"
import { SignDialog } from "@/components/promoter/sharing/sign-dialog"
import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EditorialPageTitle, EmptyBlock, PromoterPage, SkeletonBlock } from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import { SavedViews, type SavedView } from "@/components/promoter/saved-views"
import { ShowFilterSelect, matchesShowFilter, type ShowFilter } from "@/components/promoter/show-filter-select"
import { AttentionStrip, FILTER_FIELD, ListToolbar, normalize, type RowAction } from "@/components/promoter/list-toolbar"
import { ContractRow } from "@/components/promoter/contract/contract-row"
import { TYPE_LABEL } from "@/components/promoter/contract/form"
import { useShowNames } from "@/hooks/use-show-names"
import { contractStage, type ContractStage } from "@/lib/promoter/contract-status-styles"
import { errorMessage, loadFailed, toast } from "@/lib/toast"
import { contractsAttention, formatDate, loadOverdue, type OverduePayment } from "@/lib/promoter/contracts-attention"
import { getMyArtists } from "@/lib/api/artist"
import {
  getContracts,
  archiveContract,
  cancelContract,
  cloneContract,
  downloadContractPdf,
  isShareable,
} from "@/lib/api/contract"
import type { ContractSummaryResponse, ContractType } from "@/lib/api/types/contract"

type Tab = "all" | Exclude<ContractStage, "closed">

/** Filtros de la lista, tal como se guardan en las vistas. */
interface ContractsView { tab: Tab; type: "all" | ContractType; show: ShowFilter; closed: boolean }
const DEFAULT_VIEW: ContractsView = { tab: "all", type: "all", show: "ALL", closed: false }
const BUILT_IN_VIEWS: SavedView<ContractsView>[] = [
  { id: "unassigned", label: "Sin asignar", state: { ...DEFAULT_VIEW, show: "UNASSIGNED" } },
]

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
        void loadOverdue(list).then(setOverdue)
      })
      .catch(() => setError("No se pudieron cargar los contratos"))
      .finally(() => setLoading(false))
    getMyArtists()
      .then((artists) => setArtistNames(new Map(artists.map((a) => [a.id, a.name]))))
      .catch(loadFailed("los artistas"))
  }, [])

  /** Nombre legible: con quién · para qué producción · cuándo. */
  const titleOf = useCallback((c: ContractSummaryResponse) => {
    const who = (c.linkedArtistId && artistNames.get(c.linkedArtistId)) || c.partyBName || "Sin contraparte"
    const production = c.linkedShowId ? showNames?.get(c.linkedShowId) : undefined
    return [who, production, c.perfEventDate && formatDate(c.perfEventDate)].filter(Boolean).join(" · ")
  }, [artistNames, showNames])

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

  const attention = useMemo(() => contractsAttention(contracts, overdue, titleOf), [contracts, overdue, titleOf])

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
  }, [contracts, query, view.closed, view.type, view.show, titleOf])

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
              {filtered.map((c) => (
                <ContractRow
                  key={c.id}
                  contract={c}
                  title={titleOf(c)}
                  showNames={showNames}
                  actions={actionsFor(c)}
                  busy={busyId === c.id}
                  onSign={() => setDialog({ kind: "sign", contract: c })}
                />
              ))}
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
