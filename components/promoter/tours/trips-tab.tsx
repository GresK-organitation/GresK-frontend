"use client"

import { useState } from "react"
import type { ItinerarySegment } from "@/lib/api/types/logistics"
import { formatDay, SEGMENT_LABELS, toMadridTime, tripsByDay, type TourPlan } from "@/lib/promoter/tours"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, editorialStatusBadge } from "@/components/ui/editorial"
import { TabHead } from "./parts"
import { TripForm } from "./trip-form"

/** Los vuelos, trenes y traslados, por día de salida. */
export function TripsTab({ plan, onChanged }: { plan: TourPlan; onChanged: () => void }) {
  const { tour, members, trips } = plan
  const [open, setOpen] = useState<"new" | ItinerarySegment | null>(null)

  return (
    <section>
      <TabHead title="Viajes" description="Vuelos, trenes y carretera, y quién va en cada uno. Todas las horas, en hora de Madrid.">
        <button type="button" onClick={() => setOpen("new")} className={EDITORIAL_BTN_INVERSE}>+ Añadir trayecto</button>
      </TabHead>

      {trips.length === 0 && <p className={`p-6 text-sm text-black/80 ${EDITORIAL_CARD}`}>Todavía no hay trayectos.</p>}
      <div className="space-y-6">
        {tripsByDay(trips).map(([day, list]) => (
          <div key={day}>
            <h3 className="mb-2 text-sm! font-bold text-black">{formatDay(day)}</h3>
            <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
              {list.map((trip) => <Trip key={trip.id} trip={trip} day={day} plan={plan} onOpen={() => setOpen(trip)} />)}
            </ul>
          </div>
        ))}
      </div>

      {open && (
        <TripForm
          tour={tour}
          trip={open === "new" ? null : open}
          members={members}
          onClose={() => setOpen(null)}
          onSaved={() => { setOpen(null); onChanged() }}
        />
      )}
    </section>
  )
}

function Trip({ trip, day, plan: { members }, onOpen }: { trip: ItinerarySegment; day: string; plan: TourPlan; onOpen: () => void }) {
  const travelers = members.filter((m) => trip.travelerIds.includes(m.id))
  const everyone = travelers.length > 1 && travelers.length === members.filter((m) => m.active).length
  const arrival = trip.arrivalAt && toMadridTime(trip.arrivalAt)
  const route = `${trip.departureLocation} → ${trip.arrivalLocation}`
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
      <div className="min-w-0 flex-1 text-sm">
        <p className="text-base font-bold text-black">{route}</p>
        <p className="font-semibold text-black tabular-nums">
          {toMadridTime(trip.departureAt).slice(11)}
          {arrival && ` – ${arrival.slice(11)}`}
          {arrival && arrival.slice(0, 10) !== day && ` (${formatDay(arrival.slice(0, 10))})`}
        </p>
        <p className="text-black/70">
          {[SEGMENT_LABELS[trip.type], trip.carrierOrOperator, trip.segmentCode, trip.confirmationReference && `Localizador ${trip.confirmationReference}`, trip.seatOrCapacityInfo]
            .filter(Boolean).join(" · ")}
        </p>
        {trip.notes && <p className="whitespace-pre-line text-black/70">{trip.notes}</p>}
        <p className="mt-1 text-black/70">{everyone ? `Va todo el grupo (${travelers.length})` : travelers.map((m) => m.displayName).join(", ")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {travelers.length === 0 && <span className={editorialStatusBadge("warning")}>Sin viajeros</span>}
        {trip.voucherUrl && /^https?:\/\//i.test(trip.voucherUrl) && (
          <a href={trip.voucherUrl} target="_blank" rel="noreferrer" aria-label={`Billete de ${route}`} className={EDITORIAL_BTN}>Billete</a>
        )}
        <button type="button" onClick={onOpen} aria-label={`Abrir ${route}`} className={EDITORIAL_BTN}>Abrir</button>
      </div>
    </li>
  )
}
