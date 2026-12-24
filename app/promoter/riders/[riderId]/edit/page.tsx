"use client"

import { SendDialog } from "@/components/promoter/sharing/send-dialog"
import { ShareDialog } from "@/components/promoter/sharing/share-dialog"
import { useCallback, useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Plus, Trash2 } from "lucide-react"
import {
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialBackLink,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
  editorialStatusBadge,
  editorialTabClass,
} from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import { RowMenu } from "@/components/promoter/list-toolbar"
import { StagePlotEditor } from "@/components/promoter/stage-plot-editor"
import { RiderLineItemCard } from "@/components/promoter/rider-line-item-card"
import { RiderLineItemAddForm } from "@/components/promoter/rider-line-item-add-form"
import { getMyArtists } from "@/lib/api/artist"
import {
  getRider,
  updateRider,
  publishRider,
  cloneRider,
  downloadRiderPdf,
  addRiderLineItem,
  removeRiderLineItem,
  setRiderArchived,
  updateRiderLineItem,
  setLineItemFulfillment,
  proposeLineItemSubstitution,
  decideLineItemSubstitution,
  isHospitalityCategory,
  TECHNICAL_RIDER_CATEGORIES,
  HOSPITALITY_RIDER_CATEGORIES,
  FULFILLMENT_SOURCE_LABELS,
} from "@/lib/api/rider"
import type {
  FulfillmentSource,
  RiderResponse,
  StageElementData,
  StaffMemberData,
  UpdateRiderPayload,
} from "@/lib/api/types/rider"
import { errorMessage, loadFailed, toast } from "@/lib/toast"

/** Pausa tras la última tecla antes de guardar. */
const AUTOSAVE_MS = 800

const FIELD = "w-full border border-black bg-white px-3 py-2 text-sm text-black outline-none focus:bg-[#F4F1EA]"

// ── Datos generales (se guardan solos) ────────────────────────────────────────

interface Draft {
  name: string
  soundCheckMinutes: string
  soundCheckNotes: string
  width: string
  depth: string
  height: string
  outlets: string
  drumRiser: boolean
  stageElements: StageElementData[]
  staff: StaffMemberData[]
  technicalNotes: string
  hospitalityNotes: string
}

function toDraft(r: RiderResponse): Draft {
  const d = r.stageDimensions
  return {
    name: r.name,
    soundCheckMinutes: r.soundCheckDurationMinutes?.toString() ?? "",
    soundCheckNotes: r.soundCheckNotes ?? "",
    width: d?.widthMeters?.toString() ?? "",
    depth: d?.depthMeters?.toString() ?? "",
    height: d?.minHeightMeters?.toString() ?? "",
    outlets: d?.powerOutlets?.toString() ?? "",
    drumRiser: d?.hasDrumRiser ?? false,
    stageElements: r.stageElements ?? [],
    staff: r.staff ?? [],
    technicalNotes: r.additionalNotes ?? "",
    hospitalityNotes: r.hospitalityNotes ?? "",
  }
}

const num = (s: string) => (Number.isFinite(parseFloat(s)) ? parseFloat(s) : null)

function toPayload(d: Draft): UpdateRiderPayload {
  return {
    name: d.name.trim() || null,
    soundCheckDurationMinutes: num(d.soundCheckMinutes),
    soundCheckNotes: d.soundCheckNotes,
    stageDimensions: {
      widthMeters: num(d.width),
      depthMeters: num(d.depth),
      minHeightMeters: num(d.height),
      powerOutlets: num(d.outlets),
      hasDrumRiser: d.drumRiser,
    },
    stageElements: d.stageElements,
    // Una fila a medio escribir se queda en pantalla y se guarda cuando tenga rol y nombre.
    staff: d.staff.filter((s) => s.role.trim() && s.name.trim()),
    additionalNotes: d.technicalNotes,
    hospitalityNotes: d.hospitalityNotes,
  }
}

type SaveState = "saved" | "pending" | "error"

// ── Page ──────────────────────────────────────────────────────────────────────

export default function RiderEditorPage() {
  const { riderId } = useParams<{ riderId: string }>()
  const router = useRouter()

  const [rider, setRider] = useState<RiderResponse | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [artistName, setArtistName] = useState("")
  const [loading, setLoading] = useState(true)
  const [section, setSection] = useState<"technical" | "hospitality">("technical")
  const [saveState, setSaveState] = useState<SaveState>("saved")
  const [busy, setBusy] = useState(false)
  const [dialog, setDialog] = useState<"send" | "share" | null>(null)

  // Todas las escrituras van en fila: dos a la vez sobre el mismo rider se pisarían.
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const next = queue.current.then(task, task)
    queue.current = next.catch(() => undefined)
    return next
  }, [])

  const unsaved = useRef<Draft | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  /** Guarda ya lo que haya pendiente. */
  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current)
    const pending = unsaved.current
    if (!pending) return
    unsaved.current = null
    try {
      const updated = await enqueue(() => updateRider(riderId, toPayload(pending)))
      setRider(updated)
      if (!unsaved.current) setSaveState("saved")
    } catch (e) {
      unsaved.current ??= pending
      setSaveState("error")
      toast.error(errorMessage(e, "No se pudieron guardar los cambios"))
      throw e
    }
  }, [enqueue, riderId])

  function change(patch: Partial<Draft>) {
    setDraft((current) => {
      if (!current) return current
      const next = { ...current, ...patch }
      unsaved.current = next
      return next
    })
    setSaveState("pending")
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => void flush().catch(() => undefined), AUTOSAVE_MS)
  }

  useEffect(() => {
    getRider(riderId)
      .then((r) => {
        setRider(r)
        setDraft(toDraft(r))
        getMyArtists()
          .then((all) => setArtistName(all.find((a) => a.id === r.artistId)?.name ?? "Artista"))
          .catch(loadFailed("los artistas"))
      })
      .catch(() => setRider(null))
      .finally(() => setLoading(false))
  }, [riderId])

  // Al salir de la página se guarda lo que quede; al cerrar la pestaña, el navegador avisa.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (unsaved.current) e.preventDefault() }
    window.addEventListener("beforeunload", warn)
    return () => {
      window.removeEventListener("beforeunload", warn)
      void flush().catch(() => undefined)
    }
  }, [flush])

  /** Cambios sobre ítems: se aplican al momento y devuelven el rider actualizado. */
  const apply = async (task: () => Promise<RiderResponse>) => {
    setRider(await enqueue(task))
  }

  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true)
    try {
      await flush()
      await enqueue(action)
    } catch (e) {
      toast.error(errorMessage(e, failure))
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <PromoterPage>
        <SkeletonBlock className="mb-6 h-24" />
        <SkeletonBlock className="h-64" />
      </PromoterPage>
    )
  }

  if (!rider || !draft) {
    return (
      <PromoterPage>
        <EditorialBackLink href="/promoter/riders" label="RIDERS" />
        <EmptyBlock title="Rider no encontrado" />
      </PromoterPage>
    )
  }

  const ready = rider.status === "PUBLISHED"
  /** Antes de enviar o compartir se guarda lo pendiente. */
  const open = (which: "send" | "share") => void flush().then(() => setDialog(which)).catch(() => undefined)
  const technical = rider.lineItems.filter((i) => !isHospitalityCategory(i.category))
  const hospitality = rider.lineItems.filter((i) => isHospitalityCategory(i.category))
  const missing = [
    rider.lineItems.length === 0 && "Añade al menos un ítem",
    technical.some((i) => i.category !== "OTHER") && !(num(draft.width) && num(draft.depth)) && "Indica el ancho y el fondo del escenario",
  ].filter((m): m is string => !!m)
  const coverage = (Object.keys(FULFILLMENT_SOURCE_LABELS) as FulfillmentSource[])
    .map((source) => ({ source, count: rider.lineItems.filter((i) => i.fulfillmentSource === source).length }))
    .filter((c) => c.count > 0)

  const items = (list: RiderResponse["lineItems"]) =>
    list.map((item) => (
      <RiderLineItemCard
        key={item.id}
        item={item}
        onRemove={() => apply(() => removeRiderLineItem(riderId, item.id))}
        onEdit={(payload) => apply(() => updateRiderLineItem(riderId, item.id, payload))}
        onSetFulfillment={(source) => apply(() => setLineItemFulfillment(riderId, item.id, source))}
        onProposeSubstitution={(payload) => apply(() => proposeLineItemSubstitution(riderId, item.id, { ...payload, proposedBy: "PROMOTER" }))}
        onDecideSubstitution={(approve) => apply(() => decideLineItemSubstitution(riderId, item.id, approve))}
      />
    ))

  const numberField = (label: string, value: string, key: "width" | "depth" | "height" | "outlets" | "soundCheckMinutes") => (
    <label className="block text-sm font-semibold text-black">
      {label}
      <input type="number" min={0} step="any" value={value} onChange={(e) => change({ [key]: e.target.value })} className={`mt-1 ${FIELD}`} />
    </label>
  )

  const notes = (label: string, value: string, onValue: (v: string) => void, placeholder: string) => (
    <label className={`block p-5 text-sm font-semibold text-black ${EDITORIAL_CARD}`}>
      {label}
      <textarea rows={4} value={value} onChange={(e) => onValue(e.target.value)} placeholder={placeholder} className={`mt-2 resize-y font-normal ${FIELD}`} />
    </label>
  )

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/riders" label="RIDERS" />

      <div className="mb-6 border-b-2 border-black pb-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className={editorialStatusBadge(ready ? "success" : "neutral")}>{ready ? "Listo" : "Borrador"}</span>
          <HelpTip term="publicar" />
          {rider.archived && <span className={editorialStatusBadge("neutral")}>Archivado</span>}
          <span role="status" className={`text-xs ${saveState === "error" ? "font-bold text-[#FF3B00]" : "text-black/65"}`}>
            {saveState === "saved" ? "Todo guardado" : saveState === "pending" ? "Guardando…" : "Sin guardar"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            aria-label="Nombre del rider"
            value={draft.name}
            maxLength={80}
            onChange={(e) => change({ name: e.target.value })}
            className="min-w-0 flex-1 border border-transparent bg-transparent text-2xl font-black text-black outline-none hover:border-black/30 focus:border-black focus:bg-white sm:text-3xl"
          />
          {!ready && (
            <button
              onClick={() => void run(async () => { setRider(await publishRider(riderId)); toast.success("Rider listo para vincular a un show") }, "No se pudo marcar como listo")}
              disabled={busy || missing.length > 0}
              className={EDITORIAL_BTN_INVERSE}
            >
              Marcar como listo
            </button>
          )}
          <RowMenu
            label={draft.name}
            busy={busy}
            actions={[
              { label: "Enviar por email", onSelect: () => open("send") },
              { label: "Enlace público", onSelect: () => open("share") },
              { label: "Descargar PDF", onSelect: () => void run(() => downloadRiderPdf(riderId), "No se pudo descargar el PDF") },
              {
                label: "Duplicar",
                onSelect: () => void run(async () => { router.push(`/promoter/riders/${(await cloneRider(riderId)).id}/edit`) }, "No se pudo duplicar el rider"),
              },
              {
                label: rider.archived ? "Recuperar" : "Archivar",
                onSelect: () => void run(async () => { setRider(await setRiderArchived(riderId, !rider.archived)) }, "No se pudo archivar el rider"),
              },
            ]}
          />
        </div>
        <p className="mt-1 text-sm text-black/70">{artistName}</p>
      </div>

      {!ready && missing.length > 0 && (
        <div className="mb-4 border border-[#FF3B00] bg-white px-4 py-3 text-sm text-black">
          <strong>Para marcarlo como listo:</strong> {missing.join(" · ")}.
        </div>
      )}
      {ready && (
        <p className="mb-4 text-sm text-black/70">
          Los cambios se guardan al momento. Si este rider ya está en un show, allí te avisaremos para actualizar su checklist.
        </p>
      )}
      {coverage.length > 0 && (
        <p className="mb-4 text-sm text-black">
          <strong>Quién lo pone:</strong> {coverage.map((c) => `${FULFILLMENT_SOURCE_LABELS[c.source]} ${c.count}`).join(" · ")}
        </p>
      )}

      <div className="mb-6 flex flex-wrap items-center gap-2" role="group" aria-label="Apartados del rider">
        <button onClick={() => setSection("technical")} aria-pressed={section === "technical"} className={editorialTabClass(section === "technical")}>
          Técnico <span className="ml-1 opacity-65">{technical.length}</span>
        </button>
        <button onClick={() => setSection("hospitality")} aria-pressed={section === "hospitality"} className={editorialTabClass(section === "hospitality")}>
          Hospitalidad <span className="ml-1 opacity-65">{hospitality.length}</span>
        </button>
        {section === "hospitality" && <HelpTip term="hospitalidad" />}
      </div>

      {section === "technical" ? (
        <div className="space-y-6">
          <section className="space-y-3">
            <p className="text-base font-black text-black">Sonido, backline y luces</p>
            {items(technical)}
            <RiderLineItemAddForm key="technical" categories={TECHNICAL_RIDER_CATEGORIES} onAdd={(p) => apply(() => addRiderLineItem(riderId, p))} />
          </section>

          <section className={`space-y-4 p-5 ${EDITORIAL_CARD}`}>
            <p className="text-base font-black text-black">Escenario</p>
            <div className="grid gap-3 sm:grid-cols-4">
              {numberField("Ancho (m)", draft.width, "width")}
              {numberField("Fondo (m)", draft.depth, "depth")}
              {numberField("Altura mín. (m)", draft.height, "height")}
              {numberField("Tomas de corriente", draft.outlets, "outlets")}
            </div>
            <label className="flex items-center gap-2 text-sm text-black">
              <input type="checkbox" checked={draft.drumRiser} onChange={(e) => change({ drumRiser: e.target.checked })} className="accent-black" />
              Necesita tarima de batería
            </label>
            <div>
              <p className="mb-2 text-sm font-semibold text-black">Plano del escenario</p>
              <StagePlotEditor elements={draft.stageElements} onChange={(stageElements) => change({ stageElements })} />
            </div>
          </section>

          <section className={`space-y-3 p-5 ${EDITORIAL_CARD}`}>
            <p className="text-base font-black text-black">Prueba de sonido</p>
            <div className="sm:w-48">{numberField("Duración (min)", draft.soundCheckMinutes, "soundCheckMinutes")}</div>
            <textarea aria-label="Notas de la prueba de sonido" rows={3} value={draft.soundCheckNotes}
              onChange={(e) => change({ soundCheckNotes: e.target.value })} placeholder="Condiciones de la prueba…" className={`resize-y ${FIELD}`} />
          </section>

          <section className={`space-y-3 p-5 ${EDITORIAL_CARD}`}>
            <p className="text-base font-black text-black">Equipo que viaja con el artista</p>
            {draft.staff.map((member, i) => (
              <div key={i} className="flex items-center gap-2">
                <input aria-label="Función" placeholder="Función" value={member.role} className={FIELD}
                  onChange={(e) => change({ staff: draft.staff.map((s, x) => (x === i ? { ...s, role: e.target.value } : s)) })} />
                <input aria-label="Nombre" placeholder="Nombre" value={member.name} className={FIELD}
                  onChange={(e) => change({ staff: draft.staff.map((s, x) => (x === i ? { ...s, name: e.target.value } : s)) })} />
                <button type="button" aria-label="Quitar persona" onClick={() => change({ staff: draft.staff.filter((_, x) => x !== i) })}
                  className="text-black/60 hover:text-[#FF3B00]">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => change({ staff: [...draft.staff, { role: "", name: "" }] })}
              className="flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
              <Plus className="h-4 w-4" /> Añadir persona
            </button>
          </section>

          {notes("Notas técnicas", draft.technicalNotes, (technicalNotes) => change({ technicalNotes }), "Cualquier detalle que no encaje en un ítem…")}
        </div>
      ) : (
        <div className="space-y-6">
          <section className="space-y-3">
            <p className="text-base font-black text-black">Catering, camerino, dietas, alojamiento y transporte</p>
            {items(hospitality)}
            <RiderLineItemAddForm key="hospitality" categories={HOSPITALITY_RIDER_CATEGORIES} onAdd={(p) => apply(() => addRiderLineItem(riderId, p))} />
          </section>
          {notes("Notas de hospitalidad", draft.hospitalityNotes, (hospitalityNotes) => change({ hospitalityNotes }), "Alergias, horarios de comida, preferencias…")}
        </div>
      )}

      {dialog === "send" && (
        <SendDialog kind="rider" id={riderId} defaultSubject={`Rider ${draft.name} · ${artistName}`.slice(0, 200)} onClose={() => setDialog(null)} />
      )}
      {dialog === "share" && <ShareDialog kind="rider" id={riderId} onClose={() => setDialog(null)} />}
    </PromoterPage>
  )
}
