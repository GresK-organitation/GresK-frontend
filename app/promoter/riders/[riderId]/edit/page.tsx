"use client"

import { SendDialog } from "@/components/promoter/sharing/send-dialog"
import { ShareDialog } from "@/components/promoter/sharing/share-dialog"
import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { EDITORIAL_BTN_INVERSE, EditorialBackLink, EmptyBlock, PromoterPage, SkeletonBlock, editorialStatusBadge, editorialTabClass } from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import { RowMenu } from "@/components/promoter/list-toolbar"
import { num, toDraft } from "@/components/promoter/rider/draft"
import { NotesField, TechnicalSection } from "@/components/promoter/rider/technical-section"
import { RiderLineItemCard } from "@/components/promoter/rider-line-item-card"
import { RiderLineItemAddForm } from "@/components/promoter/rider-line-item-add-form"
import { useRiderDraft } from "@/hooks/use-rider-draft"
import { getMyArtists } from "@/lib/api/artist"
import { getRider, publishRider, cloneRider, downloadRiderPdf, addRiderLineItem, removeRiderLineItem, setRiderArchived, updateRiderLineItem, setLineItemFulfillment, proposeLineItemSubstitution, decideLineItemSubstitution, isHospitalityCategory, TECHNICAL_RIDER_CATEGORIES, HOSPITALITY_RIDER_CATEGORIES, FULFILLMENT_SOURCE_LABELS } from "@/lib/api/rider"
import type { FulfillmentSource, RiderResponse } from "@/lib/api/types/rider"
import { errorMessage, loadFailed, toast } from "@/lib/toast"

export default function RiderEditorPage() {
  const { riderId } = useParams<{ riderId: string }>()
  const router = useRouter()

  const [rider, setRider] = useState<RiderResponse | null>(null)
  const [artistName, setArtistName] = useState("")
  const [loading, setLoading] = useState(true)
  const [section, setSection] = useState<"technical" | "hospitality">("technical")
  const [busy, setBusy] = useState(false)
  const [dialog, setDialog] = useState<"send" | "share" | null>(null)
  const { draft, setDraft, change, flush, enqueue, saveState } = useRiderDraft(riderId, setRider)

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
  }, [riderId, setDraft])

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

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/riders" label="RIDERS" />

      <div className="mb-6 border-b-2 border-black pb-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className={editorialStatusBadge(ready ? "success" : "neutral")}>{ready ? "Listo" : "Borrador"}</span>
          <HelpTip term="publicar" />
          {rider.archived && <span className={editorialStatusBadge("neutral")}>Archivado</span>}
          <span role="status" className={`text-xs ${saveState === "error" ? "font-bold text-[#c42e00]" : "text-black/65"}`}>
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
        <TechnicalSection draft={draft} change={change}>
          <section className="space-y-3">
            <p className="text-base font-black text-black">Sonido, backline y luces</p>
            {items(technical)}
            <RiderLineItemAddForm key="technical" categories={TECHNICAL_RIDER_CATEGORIES} onAdd={(p) => apply(() => addRiderLineItem(riderId, p))} />
          </section>
        </TechnicalSection>
      ) : (
        <div className="space-y-6">
          <section className="space-y-3">
            <p className="text-base font-black text-black">Catering, camerino, dietas, alojamiento y transporte</p>
            {items(hospitality)}
            <RiderLineItemAddForm key="hospitality" categories={HOSPITALITY_RIDER_CATEGORIES} onAdd={(p) => apply(() => addRiderLineItem(riderId, p))} />
          </section>
          <NotesField
            label="Notas de hospitalidad"
            value={draft.hospitalityNotes}
            onChange={(hospitalityNotes) => change({ hospitalityNotes })}
            placeholder="Alergias, horarios de comida, preferencias…"
          />
        </div>
      )}

      {dialog === "send" && (
        <SendDialog kind="rider" id={riderId} defaultSubject={`Rider ${draft.name} · ${artistName}`.slice(0, 200)} onClose={() => setDialog(null)} />
      )}
      {dialog === "share" && <ShareDialog kind="rider" id={riderId} onClose={() => setDialog(null)} />}
    </PromoterPage>
  )
}
