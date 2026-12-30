"use client"

import { useState } from "react"
import { ApiError } from "@/lib/api/client"
import { downloadRoomingListCsv, generateRoomAssignments } from "@/lib/api/logistics"
import type { RoomingListResponse } from "@/lib/api/types/logistics"
import { eur } from "@/lib/promoter/expenses"
import { formatRange, hasUnwantedPair, nights, roomSlots, stayCost, withoutRoom, type TourPlan } from "@/lib/promoter/tours"
import { errorMessage, toast } from "@/lib/toast"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, editorialStatusBadge } from "@/components/ui/editorial"
import { RowMenu } from "@/components/promoter/list-toolbar"
import { HotelForm } from "./hotel-form"
import { RoomsForm } from "./rooms-form"
import { TabHead } from "./parts"

type Open = { form: "hotel"; hotel: RoomingListResponse | null } | { form: "rooms"; hotel: RoomingListResponse }

/** Los hoteles de la gira y quién duerme en cada habitación. */
export function HotelsTab({ plan, onChanged }: { plan: TourPlan; onChanged: () => void }) {
  const { tour, members, hotels } = plan
  const [open, setOpen] = useState<Open | null>(null)
  const close = () => setOpen(null)
  const saved = () => { close(); onChanged() }

  return (
    <section>
      <TabHead title="Hoteles" description="Cada estancia, sus habitaciones y quién duerme en cada una. El reparto se descarga en CSV para mandarlo al hotel.">
        <button type="button" onClick={() => setOpen({ form: "hotel", hotel: null })} className={EDITORIAL_BTN_INVERSE}>+ Añadir hotel</button>
      </TabHead>
      {hotels.length === 0 && <p className={`p-6 text-sm text-black/80 ${EDITORIAL_CARD}`}>Todavía no hay hoteles.</p>}
      <ul className="space-y-4">
        {hotels.map((hotel) => (
          <Hotel
            key={hotel.id}
            hotel={hotel}
            plan={plan}
            onChanged={onChanged}
            onEdit={() => setOpen({ form: "hotel", hotel })}
            onRooms={() => setOpen({ form: "rooms", hotel })}
          />
        ))}
      </ul>
      {open?.form === "hotel" && <HotelForm tour={tour} hotel={open.hotel} onClose={close} onSaved={saved} />}
      {open?.form === "rooms" && <RoomsForm hotel={open.hotel} members={members} onClose={close} onSaved={saved} />}
    </section>
  )
}

function Hotel({ hotel, plan: { members }, onChanged, onEdit, onRooms }: {
  hotel: RoomingListResponse
  plan: TourPlan
  onChanged: () => void
  onEdit: () => void
  onRooms: () => void
}) {
  const [busy, setBusy] = useState(false)
  const slots = roomSlots(hotel)
  const pending = withoutRoom(members, hotel.assignments)
  const total = nights(hotel.checkInDate, hotel.checkOutDate)
  const cost = stayCost(hotel)
  const names = (ids: string[]) => ids.map((id) => members.find((m) => m.id === id)?.displayName ?? "Alguien que ya no está en el grupo").join(" y ")

  async function run(action: () => Promise<unknown>, failure: string) {
    setBusy(true)
    try {
      await action()
      return true
    } catch (e) {
      const full = e instanceof ApiError && e.code === "INSUFFICIENT_ROOM_ALLOTMENT"
      toast.error(full ? "Con esas habitaciones no cabe todo el grupo respetando sus preferencias. Contrata más o repártelas a mano." : errorMessage(e, failure))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function generate() {
    if (hotel.assignments.length > 0 && !window.confirm("¿Repartir de nuevo? Se pierde el reparto actual, con sus números de habitación.")) return
    if (await run(() => generateRoomAssignments(hotel.id), "No se pudieron repartir las habitaciones")) onChanged()
  }

  return (
    <li className={EDITORIAL_CARD}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black p-4">
        <div className="min-w-0 text-sm">
          <h3 className="text-lg! font-extrabold text-black">{hotel.hotelName}</h3>
          {hotel.hotelAddress && <p className="text-black/70">{hotel.hotelAddress}</p>}
          <p className="font-semibold text-black">
            {formatRange(hotel.checkInDate, hotel.checkOutDate)} · {total === 1 ? "1 noche" : `${total} noches`}
            {cost.length > 0 && ` · ${cost.map((c) => eur(c.amount, c.currency)).join(" + ")}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={generate} disabled={busy || slots.length === 0 || !members.some((m) => m.active)} className={EDITORIAL_BTN}>Repartir automáticamente</button>
          <RowMenu
            label={hotel.hotelName}
            busy={busy}
            actions={[
              { label: "Repartir a mano", onSelect: onRooms, disabled: slots.length === 0, hint: "Apunta antes las habitaciones contratadas." },
              { label: "Descargar CSV para el hotel", onSelect: () => void run(() => downloadRoomingListCsv(hotel.id), "No se pudo descargar el reparto"), disabled: hotel.assignments.length === 0, hint: "Reparte antes las habitaciones." },
              { label: "Cambiar hotel y habitaciones", onSelect: onEdit },
            ]}
          />
        </div>
      </div>
      {slots.length === 0 ? <p className="p-4 text-sm text-black/70">Sin habitaciones contratadas.</p> : (
        <ul className="grid overflow-hidden sm:grid-cols-2 lg:grid-cols-3">
          {slots.map((slot) => (
            <li key={slot.label} className="-mb-px -mr-px border-b border-r border-black/15 p-4 text-sm">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                {slot.label}{slot.roomNumber && ` · N.º ${slot.roomNumber}`}
              </p>
              <p className={slot.occupantIds.length > 0 ? "mt-1 font-semibold text-black" : "mt-1 text-black/65"}>{names(slot.occupantIds) || "Libre"}</p>
              {hasUnwantedPair(slot.occupantIds, members) && <p className="mt-1 font-semibold text-[#c42e00]">Han pedido no compartir</p>}
            </li>
          ))}
        </ul>
      )}
      {pending.length > 0 && (
        <p className="border-t border-black p-4 text-sm text-black">
          <span className={`mr-2 ${editorialStatusBadge("warning")}`}>Sin habitación</span>{pending.map((m) => m.displayName).join(", ")}
        </p>
      )}
    </li>
  )
}
