"use client"

import { useState } from "react"
import type { ItinerarySegment, ItinerarySegmentPayload, SegmentType, TourResponse, TravelPartyMember } from "@/lib/api/types/logistics"
import { useSubmit } from "@/hooks/use-submit"
import { changeTrips } from "@/lib/promoter/tour-plan"
import { fromMadridTime, SEGMENT_LABELS, toMadridTime } from "@/lib/promoter/tours"
import { Drawer, Field, FIELD, TEXT_BTN } from "@/components/promoter/show/expenses/parts"
import { CHECKBOX, FormFooter, orNull } from "./parts"

/** Un trayecto. Uno nuevo empieza con todo el grupo dentro, que es lo habitual. */
export function TripForm({ tour, trip, members, onClose, onSaved }: {
  tour: TourResponse
  trip: ItinerarySegment | null
  members: TravelPartyMember[]
  onClose: () => void
  onSaved: () => void
}) {
  const [draft, setDraft] = useState(() => ({
    type: trip?.type ?? ("GROUND_TRANSPORT" as SegmentType),
    from: trip?.departureLocation ?? "",
    to: trip?.arrivalLocation ?? "",
    departure: trip ? toMadridTime(trip.departureAt) : `${tour.startDate}T10:00`,
    arrival: trip?.arrivalAt ? toMadridTime(trip.arrivalAt) : "",
    operator: trip?.carrierOrOperator ?? "",
    code: trip?.segmentCode ?? "",
    reference: trip?.confirmationReference ?? "",
    seats: trip?.seatOrCapacityInfo ?? "",
    voucher: trip?.voucherUrl ?? "",
    notes: trip?.notes ?? "",
    travelers: trip?.travelerIds ?? members.filter((m) => m.active).map((m) => m.id),
  }))
  const { busy, error, setError, submit } = useSubmit()
  const change = (patch: Partial<typeof draft>) => setDraft((prev) => ({ ...prev, ...patch }))
  const travelers = members.filter((m) => m.active || draft.travelers.includes(m.id))

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (draft.arrival && draft.arrival < draft.departure) return setError("La llegada no puede ser anterior a la salida.")
    const segment: ItinerarySegmentPayload = {
      id: trip?.id,
      type: draft.type,
      departureAt: fromMadridTime(draft.departure),
      departureLocation: draft.from.trim(),
      arrivalAt: draft.arrival ? fromMadridTime(draft.arrival) : null,
      arrivalLocation: draft.to.trim(),
      carrierOrOperator: orNull(draft.operator),
      segmentCode: orNull(draft.code),
      confirmationReference: orNull(draft.reference),
      seatOrCapacityInfo: orNull(draft.seats),
      voucherUrl: orNull(draft.voucher),
      notes: orNull(draft.notes),
      travelerIds: draft.travelers,
    }
    const saved = await submit(
      () => changeTrips(tour.id, (trips) => (trip ? trips.map((t) => (t.id === trip.id ? { ...segment, id: t.id } : t)) : [...trips, segment])),
      "No se pudo guardar el trayecto",
    )
    if (saved) onSaved()
  }

  async function remove() {
    if (!trip || !window.confirm("¿Quitar este trayecto de la gira? El billete no se anula solo.")) return
    if (await submit(() => changeTrips(tour.id, (trips) => trips.filter((t) => t.id !== trip.id)), "No se pudo quitar el trayecto")) onSaved()
  }

  return (
    <Drawer title={trip ? "Trayecto" : "Nuevo trayecto"} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Medio">
          <select value={draft.type} onChange={(e) => change({ type: e.target.value as SegmentType })} className={FIELD}>
            {Object.entries(SEGMENT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Desde"><input required maxLength={255} value={draft.from} onChange={(e) => change({ from: e.target.value })} className={FIELD} /></Field>
          <Field label="Hasta"><input required maxLength={255} value={draft.to} onChange={(e) => change({ to: e.target.value })} className={FIELD} /></Field>
          <Field label="Salida"><input required type="datetime-local" value={draft.departure} onChange={(e) => change({ departure: e.target.value })} className={FIELD} /></Field>
          <Field label="Llegada (opcional)"><input type="datetime-local" min={draft.departure} value={draft.arrival} onChange={(e) => change({ arrival: e.target.value })} className={FIELD} /></Field>
        </div>
        <p className="text-sm text-black/65">En hora de Madrid, también si es en otro país: así cada trayecto sale en su día del libro.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Compañía (opcional)"><input maxLength={255} value={draft.operator} onChange={(e) => change({ operator: e.target.value })} className={FIELD} /></Field>
          <Field label="N.º de vuelo o tren (opcional)"><input maxLength={50} value={draft.code} onChange={(e) => change({ code: e.target.value })} className={FIELD} /></Field>
          <Field label="Localizador (opcional)"><input maxLength={100} value={draft.reference} onChange={(e) => change({ reference: e.target.value })} className={FIELD} /></Field>
          <Field label="Asientos o plazas (opcional)"><input maxLength={255} value={draft.seats} onChange={(e) => change({ seats: e.target.value })} className={FIELD} /></Field>
        </div>
        <Field label="Enlace al billete (opcional)">
          <input type="url" pattern="https?://.*" title="Una dirección que empiece por http:// o https://" maxLength={500} value={draft.voucher} onChange={(e) => change({ voucher: e.target.value })} className={FIELD} />
        </Field>
        <Field label="Notas (opcional)"><textarea rows={2} maxLength={5000} value={draft.notes} onChange={(e) => change({ notes: e.target.value })} className={FIELD} /></Field>

        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-black">Quién va</legend>
          {travelers.length === 0 ? <p className="text-sm text-black/70">Añade antes a las personas en «Grupo».</p> : (
            <ul className="divide-y divide-black/15 border border-black bg-white">
              {travelers.map((m) => (
                <li key={m.id}>
                  <label className="flex items-center gap-3 px-3 py-2 text-sm text-black">
                    <input
                      type="checkbox"
                      checked={draft.travelers.includes(m.id)}
                      onChange={(e) => change({ travelers: e.target.checked ? [...draft.travelers, m.id] : draft.travelers.filter((id) => id !== m.id) })}
                      className={CHECKBOX}
                    />
                    {m.displayName}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </fieldset>

        <FormFooter busy={busy} error={error} label={trip ? "Guardar" : "Añadir trayecto"} onCancel={onClose} />
        {trip && <button type="button" onClick={remove} disabled={busy} className={TEXT_BTN}>Quitar trayecto</button>}
      </form>
    </Drawer>
  )
}
