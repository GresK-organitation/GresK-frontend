"use client"

import { useState } from "react"
import { changeTourStatus, updateTourDetails } from "@/lib/api/logistics"
import type { TourResponse } from "@/lib/api/types/logistics"
import { useSubmit } from "@/hooks/use-submit"
import { formatRange, isClosed, TOUR_STATUS } from "@/lib/promoter/tours"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, editorialStatusBadge } from "@/components/ui/editorial"
import { Drawer, Field, FIELD } from "@/components/promoter/show/expenses/parts"
import { TourFields, type TourDraft } from "./tour-fields"
import { FormFooter, orNull } from "./parts"

/** Qué gira es, cuándo y en qué estado. Desde aquí se pone en marcha, se termina o se cancela. */
export function TourHeader({ tour, artistName, onChanged }: { tour: TourResponse; artistName: string; onChanged: () => void }) {
  const [drawer, setDrawer] = useState<"edit" | "cancel" | null>(null)
  const { busy, error, submit } = useSubmit()
  const status = TOUR_STATUS[tour.status]

  const close = () => setDrawer(null)
  const saved = () => { close(); onChanged() }

  async function advance() {
    if (tour.status === "ACTIVE" && !window.confirm("¿Terminar la gira? Después no se puede volver a abrir.")) return
    if (await submit(() => changeTourStatus(tour.id, tour.status === "PLANNED" ? "ACTIVE" : "COMPLETED"), "No se pudo cambiar el estado")) onChanged()
  }

  return (
    <header className="mb-6 border-b-2 border-black pb-5">
      <span className={editorialStatusBadge(status.tone)}>{status.label}</span>
      <h1 className="editorial-title mt-3 break-words text-[1.65rem] font-black tracking-tight text-black sm:text-5xl">{tour.name}</h1>
      <p className="mt-2 text-sm font-semibold text-black/70">{artistName} · {formatRange(tour.startDate, tour.endDate)}</p>
      {tour.notes && <p className="mt-3 max-w-2xl whitespace-pre-line text-sm text-black/80">{tour.notes}</p>}
      {!isClosed(tour.status) && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={advance} disabled={busy} className={EDITORIAL_BTN_INVERSE}>
            {tour.status === "PLANNED" ? "Poner en marcha" : "Terminar gira"}
          </button>
          <button type="button" onClick={() => setDrawer("edit")} className={EDITORIAL_BTN}>Cambiar datos</button>
          <button type="button" onClick={() => setDrawer("cancel")} className={EDITORIAL_BTN}>Cancelar gira</button>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#c42e00]">{error}</p>}

      {drawer === "edit" && <EditTour tour={tour} onClose={close} onSaved={saved} />}
      {drawer === "cancel" && <CancelTour tour={tour} onClose={close} onSaved={saved} />}
    </header>
  )
}

interface FormProps { tour: TourResponse; onClose: () => void; onSaved: () => void }

function EditTour({ tour, onClose, onSaved }: FormProps) {
  const [draft, setDraft] = useState<TourDraft>({ name: tour.name, startDate: tour.startDate, endDate: tour.endDate, notes: tour.notes ?? "" })
  const { busy, error, submit } = useSubmit()

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (await submit(() => updateTourDetails(tour.id, { ...draft, notes: orNull(draft.notes) }), "No se pudo guardar la gira")) onSaved()
  }

  return (
    <Drawer title="Datos de la gira" onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <TourFields value={draft} onChange={(change) => setDraft((prev) => ({ ...prev, ...change }))} />
        <FormFooter busy={busy} error={error} label="Guardar" onCancel={onClose} />
      </form>
    </Drawer>
  )
}

function CancelTour({ tour, onClose, onSaved }: FormProps) {
  const [reason, setReason] = useState("")
  const { busy, error, submit } = useSubmit()

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (await submit(() => changeTourStatus(tour.id, "CANCELLED", reason.trim() || undefined), "No se pudo cancelar la gira")) onSaved()
  }

  return (
    <Drawer title="Cancelar la gira" onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <p className="text-sm text-black/80">
          No se puede deshacer. Las reservas de fecha, los viajes y los hoteles no se cancelan solos: avisa tú a las salas, los transportes y los hoteles.
        </p>
        <Field label="Motivo (opcional)" hint="Se añade a las notas de la gira.">
          <textarea rows={3} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} className={FIELD} />
        </Field>
        <FormFooter busy={busy} error={error} label="Cancelar la gira" onCancel={onClose} />
      </form>
    </Drawer>
  )
}
