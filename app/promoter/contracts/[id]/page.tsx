"use client"

import { SendDialog } from "@/components/promoter/sharing/send-dialog"
import { ShareDialog } from "@/components/promoter/sharing/share-dialog"
import { SignDialog } from "@/components/promoter/sharing/sign-dialog"
import { openSignedPdf } from "@/lib/api/sharing"
import { useCallback, useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  EDITORIAL_BTN_INVERSE,
  EditorialBackLink,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
  editorialTabClass,
} from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import { RowMenu, type RowAction } from "@/components/promoter/list-toolbar"
import { PaymentInstallmentsPanel } from "@/components/promoter/payment-installments-panel"
import {
  ClauseFields,
  FIELD,
  Field,
  LegalFields,
  PartyFields,
  PaymentFields,
  PerformanceFields,
  Section,
  WithholdingFields,
} from "@/components/promoter/contract/fields"
import {
  TYPE_LABEL,
  advisedToSend,
  fromContract,
  hasPerformance,
  longDate,
  missingToSend,
  toPayload,
  type ContractForm,
} from "@/components/promoter/contract/form"
import { ContractHistory } from "@/components/promoter/contract/history"
import { ContractPreview } from "@/components/promoter/contract/preview"
import { LayoutFields } from "@/components/promoter/contract/layout-fields"
import { DEFAULT_LAYOUT } from "@/components/promoter/contract/layout"
import { unfilledTokens } from "@/components/promoter/contract/tokens"
import { createBlueprint, archiveContract, cancelContract, cloneContract, downloadContractPdf, getContract, isShareable, linkContract, reopenContract, sendContract, unlinkContractEvent, updateContract, uploadSignedPdf } from "@/lib/api/contract"
import { getMyArtists } from "@/lib/api/artist"
import type { PromoterArtist } from "@/lib/api/types/artist"
import { getShows } from "@/lib/api/show"
import type { ShowResponse } from "@/lib/api/types/show"
import { getArtistRiders } from "@/lib/api/rider"
import type { RiderResponse } from "@/lib/api/types/rider"
import type { ContractResponse } from "@/lib/api/types/contract"
import { CONTRACT_STATUS_LABEL, CONTRACT_STATUS_STYLE, contractStage } from "@/lib/promoter/contract-status-styles"
import { useAutosave } from "@/hooks/use-autosave"
import { errorMessage, loadFailed, toast } from "@/lib/toast"

const PROGRESS = ["Borrador", "Pendiente de firma", "Firmado"]

type Tab = "document" | "payments" | "history"

export default function ContractDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const [contract, setContract] = useState<ContractResponse | null>(null)
  const [form, setForm] = useState<ContractForm | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>("document")
  const [busy, setBusy] = useState(false)
  const [artists, setArtists] = useState<PromoterArtist[]>([])
  const [shows, setShows] = useState<ShowResponse[]>([])
  const [riders, setRiders] = useState<RiderResponse[]>([])
  const fileInput = useRef<HTMLInputElement>(null)
  const [dialog, setDialog] = useState<"send" | "share" | "sign" | null>(null)
  const typeRef = useRef<ContractResponse["type"]>("PERFORMANCE")

  const save = useCallback(async (value: ContractForm) => {
    setContract(await updateContract(id, toPayload(value, typeRef.current)))
  }, [id])
  const autosave = useAutosave(save)

  useEffect(() => {
    getContract(id)
      .then((c) => {
        typeRef.current = c.type
        setContract(c)
        setForm(fromContract(c))
        // Se llega con ?tab=payments desde la lista y sus avisos.
        if (c.status === "SIGNED" && new URLSearchParams(window.location.search).get("tab") === "payments") setTab("payments")
      })
      .catch(() => setContract(null))
      .finally(() => setLoading(false))
    getMyArtists().then(setArtists).catch(loadFailed("los artistas"))
    getShows().then(setShows).catch(loadFailed("las producciones"))
  }, [id])

  const artistId = form?.artistId
  useEffect(() => {
    if (!artistId) return
    let cancelled = false
    getArtistRiders(artistId)
      .then((list) => { if (!cancelled) setRiders(list) })
      .catch(loadFailed("los riders del artista"))
    return () => { cancelled = true }
  }, [artistId])

  function change(patch: Partial<ContractForm>) {
    if (!form) return
    const next = { ...form, ...patch }
    setForm(next)
    autosave.schedule(next)
  }

  /** Antes de cualquier acción se guarda lo pendiente: así el PDF o el estado reflejan lo que se ve. */
  async function run(action: () => Promise<ContractResponse | void>, failure: string) {
    setBusy(true)
    try {
      await autosave.flush()
      const updated = await action()
      if (updated) {
        setContract(updated)
        setForm(fromContract(updated))
      }
    } catch (e) {
      toast.error(errorMessage(e, failure))
    } finally {
      setBusy(false)
    }
  }

  const confirmThen = (question: string, action: () => Promise<ContractResponse>, failure: string) => {
    if (window.confirm(question)) void run(action, failure)
  }

  /** Antes de abrir un cuadro se guarda lo pendiente: lo que se envía es lo que se ve. */
  function open(which: "send" | "share" | "sign") {
    autosave.flush().then(() => setDialog(which)).catch(() => undefined)
  }

  async function reload() {
    const c = await getContract(id)
    setContract(c)
    setForm(fromContract(c))
  }

  if (loading) {
    return (
      <PromoterPage>
        <SkeletonBlock className="mb-6 h-24" />
        <SkeletonBlock className="h-64" />
      </PromoterPage>
    )
  }

  if (!contract || !form) {
    return (
      <PromoterPage>
        <EditorialBackLink href="/promoter/contracts" label="CONTRATOS" />
        <EmptyBlock title="Contrato no encontrado" />
      </PromoterPage>
    )
  }

  const stage = contractStage(contract.status)
  const editable = stage === "draft"
  const step = stage === "signed" || contract.status === "ARCHIVED" ? 2 : stage === "pending" ? 1 : 0
  const advised = editable ? advisedToSend(form) : []
  const production = shows.find((s) => s.id === contract.linkedShowId)
  const artist = artists.find((a) => a.id === form.artistId)
  const unfilled = editable ? unfilledTokens(form, artist?.name) : []
  const missing = editable
    ? [...missingToSend(form, contract.type), ...(unfilled.length ? [`completar ${unfilled.map((t) => `[${t}]`).join(", ")}`] : [])]
    : []
  const title = [artist?.name ?? form.partyB.name ?? "Sin contraparte", production?.name, form.eventDate && longDate(form.eventDate)]
    .filter(Boolean).join(" · ")
  const tabs: [Tab, string][] = [["document", "Documento"], ...(stage === "signed" ? [["payments", "Pagos"] as [Tab, string]] : []), ["history", "Historial"]]

  const actions: RowAction[] = [
    { label: "Descargar PDF", onSelect: () => void run(() => downloadContractPdf(id, contract.referenceNumber), "No se pudo descargar el PDF") },
  ]
  if (stage !== "closed") {
    if (!editable) actions.push({ label: "Enviar por email", onSelect: () => open("send") })
    actions.push({
      label: "Enlace público",
      disabled: !isShareable(contract.status),
      hint: "Márcalo antes como enviado",
      onSelect: () => open("share"),
    })
  }
  if (stage === "signed" && contract.hasSignedPdf) {
    actions.push({ label: "Sustituir PDF firmado", onSelect: () => fileInput.current?.click() })
  }
  actions.push({
    label: "Duplicar",
    onSelect: () => void run(async () => { router.push(`/promoter/contracts/${(await cloneContract(id)).id}`) }, "No se pudo duplicar"),
  })
  actions.push({
    label: "Guardar como plantilla",
    onSelect: () => {
      const name = window.prompt("Nombre de la plantilla", `${TYPE_LABEL[contract.type]} · ${artist?.name ?? contract.referenceNumber}`)?.trim()
      if (!name) return
      void run(async () => {
        await createBlueprint({
          type: contract.type,
          name: name.slice(0, 160),
          clauses: form.clauses.map(({ title, content }) => ({ title, content })),
          paymentTerms: form.paymentTerms.map((t) => ({ ...t, paid: false })),
          jurisdiction: form.jurisdiction || null,
          layout: form.layout,
        })
        toast.success("Plantilla guardada")
      }, "No se pudo guardar la plantilla")
    },
  })
  if (stage === "pending") {
    actions.push({
      label: "Volver a borrador",
      onSelect: () => confirmThen("¿Volver a borrador para corregirlo? Se guarda una versión y el enlace público deja de verse hasta que lo envíes otra vez.", () => reopenContract(id), "No se pudo volver a borrador"),
    })
  }
  if (stage === "signed") {
    actions.push({ label: "Archivar", onSelect: () => void run(() => archiveContract(id), "No se pudo archivar") })
  }
  if (stage === "draft" || stage === "pending") {
    actions.push({
      label: "Cancelar contrato",
      onSelect: () => confirmThen("¿Cancelar el contrato? No se puede deshacer.", () => cancelContract(id), "No se pudo cancelar"),
    })
  }

  function chooseProduction(showId: string) {
    void run(async () => (showId ? linkContract(id, { showId }) : unlinkContractEvent(id)), "No se pudo cambiar la producción")
  }

  return (
    <PromoterPage>
      <input
        ref={fileInput}
        type="file"
        accept=".pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ""
          if (file) void run(async () => { const c = await uploadSignedPdf(id, file); toast.success("PDF firmado guardado"); return c }, "No se pudo subir el PDF")
        }}
      />
      <EditorialBackLink href="/promoter/contracts" label="CONTRATOS" />

      <header className="mb-6 border-b-2 border-black pb-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className={CONTRACT_STATUS_STYLE[contract.status]}>{CONTRACT_STATUS_LABEL[contract.status]}</span>
          <HelpTip term="firma" />
          {editable && (
            <span role="status" className={`text-xs ${autosave.state === "error" ? "font-bold text-[#c42e00]" : "text-black/65"}`}>
              {autosave.state === "saved" ? "Todo guardado" : autosave.state === "pending" ? "Guardando…" : "Sin guardar"}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 basis-full sm:basis-0 sm:grow">
            <p className="text-2xl font-black text-black sm:text-3xl">{title}</p>
            <p className="mt-1 text-sm text-black/70">
              {contract.referenceNumber} · {TYPE_LABEL[contract.type]}
              {contract.hasSignedPdf && " · PDF firmado subido"}
            </p>
          </div>
          {editable && (
            <button type="button" disabled={busy || missing.length > 0} className={EDITORIAL_BTN_INVERSE} onClick={() => open("send")}>
              Enviar
            </button>
          )}
          {stage === "pending" && (
            <button type="button" disabled={busy} className={EDITORIAL_BTN_INVERSE} onClick={() => open("sign")}>
              Registrar firma
            </button>
          )}
          {stage === "signed" && (
            <button type="button" disabled={busy} className={EDITORIAL_BTN_INVERSE}
              onClick={() => (contract.hasSignedPdf
                ? void run(() => openSignedPdf(id), "No se pudo descargar el PDF firmado")
                : fileInput.current?.click())}>
              {contract.hasSignedPdf ? "Descargar PDF firmado" : "Subir PDF firmado"}
            </button>
          )}
          <RowMenu label={title} actions={actions} busy={busy} />
        </div>

        {stage !== "closed" && (
          <ol aria-label="Progreso" className="mt-4 grid grid-cols-3 gap-1">
            {PROGRESS.map((label, i) => (
              <li key={label} aria-current={i === step ? "step" : undefined}
                className={`border-t-4 pt-1 text-xs ${i <= step ? "border-black font-bold text-black" : "border-black/20 text-black/55"}`}>
                {label}
              </li>
            ))}
          </ol>
        )}
      </header>

      {editable && (missing.length > 0 || advised.length > 0) && (
        <div className={`mb-5 border bg-white px-4 py-3 text-sm text-black ${missing.length ? "border-[#FF3B00]" : "border-black/30"}`}>
          {missing.length > 0 && <p><strong>Para enviarlo falta:</strong> {missing.join(", ")}.</p>}
          {advised.length > 0 && <p className="text-black/70">Recomendable: {advised.join(", ")}.</p>}
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Apartados">
        {tabs.map(([key, label]) => (
          <button key={key} type="button" onClick={() => setTab(key)} aria-pressed={tab === key} className={editorialTabClass(tab === key)}>{label}</button>
        ))}
      </div>

      {tab === "document" && (
        <div className="space-y-5">
          <Section title="Vinculado a">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Producción">
                <select value={contract.linkedShowId ?? ""} disabled={busy} onChange={(e) => chooseProduction(e.target.value)} className={FIELD}>
                  <option value="">Sin producción</option>
                  {shows.map((s) => <option key={s.id} value={s.id}>{s.name || "Sin nombre"}</option>)}
                </select>
              </Field>
              <Field label="Artista">
                <select value={form.artistId} disabled={!editable} onChange={(e) => change({ artistId: e.target.value, riderId: "" })} className={FIELD}>
                  <option value="">Sin artista</option>
                  {artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </Field>
              <Field label="Rider">
                <select value={form.riderId} disabled={!editable || !form.artistId} onChange={(e) => change({ riderId: e.target.value })} className={FIELD}>
                  <option value="">{form.artistId ? "Sin rider" : "Elige antes el artista"}</option>
                  {riders
                    .filter((r) => r.artistId === form.artistId && (!r.archived || r.id === form.riderId))
                    .map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </Field>
            </div>
          </Section>

          {editable ? (
            <>
              <Section title="Tu empresa (Parte A)">
                <PartyFields party={form.partyA} onChange={(partyA) => change({ partyA })} />
              </Section>
              <Section title="Contraparte (Parte B)">
                <PartyFields party={form.partyB} onChange={(partyB) => change({ partyB })} />
              </Section>
              {hasPerformance(contract.type) && (
                <Section title="Actuación">
                  <PerformanceFields form={form} change={change} />
                </Section>
              )}
              <Section title="Caché y pagos" help={<HelpTip term="cache" />}>
                <PaymentFields form={form} change={change} />
              </Section>
              <Section title="Retención de impuestos" help={<HelpTip term="retencion" />}>
                <WithholdingFields form={form} change={change} />
              </Section>
              <ClauseFields clauses={form.clauses} type={contract.type} onChange={(clauses) => change({ clauses })} />
              <Section title="Datos legales">
                <LegalFields form={form} change={change} />
              </Section>
              <Section title="Aspecto del documento">
                <LayoutFields layout={form.layout ?? DEFAULT_LAYOUT} onChange={(layout) => change({ layout })} />
              </Section>
              <details>
                <summary className="cursor-pointer text-base font-black text-black">Ver el documento</summary>
                <div className="mt-3">
                  <ContractPreview form={form} type={contract.type} reference={contract.referenceNumber} artistName={artist?.name} />
                </div>
              </details>
            </>
          ) : (
            <ContractPreview form={form} type={contract.type} reference={contract.referenceNumber} artistName={artist?.name} />
          )}
        </div>
      )}

      {tab === "payments" && stage === "signed" && <PaymentInstallmentsPanel contractId={contract.id} />}
      {tab === "history" && <ContractHistory contractId={contract.id} form={form} type={contract.type} />}

      {dialog === "send" && (
        <SendDialog
          kind="contract"
          id={id}
          defaultTo={form.partyB.email}
          defaultSubject={`Contrato ${contract.referenceNumber} · ${title}`.slice(0, 200)}
          onClose={() => setDialog(null)}
          onSent={() => void reload().catch(loadFailed("el contrato"))}
          onMarkSent={editable ? () => void run(() => sendContract(id), "No se pudo marcar como enviado") : undefined}
        />
      )}
      {dialog === "share" && <ShareDialog kind="contract" id={id} onClose={() => setDialog(null)} />}
      {dialog === "sign" && (
        <SignDialog contractId={id} onClose={() => setDialog(null)} onSigned={(c) => { setContract(c); setForm(fromContract(c)) }} />
      )}
    </PromoterPage>
  )
}
