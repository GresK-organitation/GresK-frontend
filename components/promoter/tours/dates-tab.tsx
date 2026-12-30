"use client"

import { useState } from "react"
import { getBookings } from "@/lib/api/booking"
import { updateTourLegs } from "@/lib/api/logistics"
import type { TourResponse } from "@/lib/api/types/logistics"
import { useLoad } from "@/hooks/use-load"
import { useSubmit } from "@/hooks/use-submit"
import { formatDay, toLegs } from "@/lib/promoter/tours"
import { toast } from "@/lib/toast"
import { EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import { availableFor, BookingPicker } from "./booking-picker"
import { CHECKBOX, TabHead } from "./parts"

/** Qué reservas de fecha del artista forman la gira. */
export function DatesTab({ tour, onChanged }: { tour: TourResponse; onChanged: () => void }) {
  const { data, error: loadError } = useLoad("reservas", () => getBookings())
  const [selected, setSelected] = useState(() => new Set(tour.legs.map((leg) => leg.bookingId)))
  const { busy, error, submit } = useSubmit()

  if (loadError) return <EmptyBlock title={loadError.message} />
  if (!data) return <SkeletonBlock className="h-48" />

  const bookings = availableFor(data, tour.artistId)
  // Fechas de la gira cuya reserva se canceló o ya no se puede leer: siguen hasta que se quiten.
  const orphans = tour.legs.filter((leg) => !bookings.some((b) => b.id === leg.bookingId))
  const next = toLegs(bookings.filter((b) => selected.has(b.id)), orphans.filter((leg) => selected.has(leg.bookingId)))
  const changed = JSON.stringify(next.map((l) => [l.bookingId, l.showDate, l.venueName])) !== JSON.stringify(tour.legs.map((l) => [l.bookingId, l.showDate, l.venueName]))

  const toggle = (id: string) => setSelected((prev) => {
    const copy = new Set(prev)
    if (!copy.delete(id)) copy.add(id)
    return copy
  })

  async function save() {
    if (await submit(() => updateTourLegs(tour.id, next), "No se pudieron guardar las fechas")) {
      toast.success("Fechas guardadas.")
      onChanged()
    }
  }

  return (
    <section>
      <TabHead title="Fechas" description="Elige qué reservas de fecha son de esta gira. El recinto y los horarios salen de cada reserva.">
        <button type="button" onClick={save} disabled={busy || !changed} className={EDITORIAL_BTN_INVERSE}>{busy ? "Guardando…" : "Guardar fechas"}</button>
      </TabHead>
      {error && <p role="alert" className="mb-4 text-sm font-semibold text-[#c42e00]">{error}</p>}
      <BookingPicker bookings={bookings} selected={selected} onToggle={toggle} />
      {orphans.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-2 text-sm! font-bold text-black">Su reserva ya no está activa</h3>
          <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
            {orphans.map((leg) => (
              <li key={leg.bookingId}>
                <label className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-[#F4F1EA]">
                  <input type="checkbox" checked={selected.has(leg.bookingId)} onChange={() => toggle(leg.bookingId)} className={CHECKBOX} />
                  <span className="text-sm">
                    <span className="block font-bold text-black">{leg.venueName}{leg.venueCity && ` · ${leg.venueCity}`}</span>
                    <span className="block text-black/70">{formatDay(leg.showDate)}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
