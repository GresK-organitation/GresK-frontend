"use client"

import { useState } from "react"
import { createRoomingList, updateRoomingList } from "@/lib/api/logistics"
import type { RoomingListPayload, RoomingListResponse, RoomType, TourResponse } from "@/lib/api/types/logistics"
import { useSubmit } from "@/hooks/use-submit"
import { parseAmount } from "@/lib/promoter/expenses"
import { changesRooms, ROOMS } from "@/lib/promoter/tours"
import { EDITORIAL_BTN } from "@/components/ui/editorial"
import { Drawer, Field, FIELD, TEXT_BTN } from "@/components/promoter/show/expenses/parts"
import { FormFooter, orNull } from "./parts"

interface AllotmentDraft { roomType: RoomType; quantity: string; cost: string; currency: string }

/** Una estancia: hotel, noches y habitaciones contratadas. */
export function HotelForm({ tour, hotel, onClose, onSaved }: {
  tour: TourResponse
  hotel: RoomingListResponse | null
  onClose: () => void
  onSaved: () => void
}) {
  const [name, setName] = useState(hotel?.hotelName ?? "")
  const [address, setAddress] = useState(hotel?.hotelAddress ?? "")
  const [checkIn, setCheckIn] = useState(hotel?.checkInDate ?? tour.startDate)
  const [checkOut, setCheckOut] = useState(hotel?.checkOutDate ?? "")
  const [rooms, setRooms] = useState<AllotmentDraft[]>(() => hotel
    ? hotel.allotments.map((a) => ({ roomType: a.roomType, quantity: String(a.quantity), cost: String(a.costAmount).replace(".", ","), currency: a.currency }))
    : [{ roomType: "TWIN", quantity: "1", cost: "", currency: "EUR" }])
  const { busy, error, setError, submit } = useSubmit()

  const allotments = rooms.map((r) => ({ roomType: r.roomType, quantity: Number(r.quantity), costAmount: parseAmount(r.cost) ?? 0, currency: r.currency }))
  const losesRooms = !!hotel && hotel.assignments.length > 0 && changesRooms(hotel.allotments, allotments)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (checkOut <= checkIn) return setError("La salida tiene que ser posterior a la entrada.")
    if (allotments.some((a) => !(a.costAmount >= 0))) return setError("Revisa los precios: solo números, como 80 o 80,50.")
    const payload: RoomingListPayload = { hotelName: name.trim(), hotelAddress: orNull(address), checkInDate: checkIn, checkOutDate: checkOut, allotments }
    if (await submit(() => (hotel ? updateRoomingList(hotel.id, payload) : createRoomingList(tour.id, payload)), "No se pudo guardar el hotel")) onSaved()
  }

  return (
    <Drawer title={hotel ? "Hotel" : "Nuevo hotel"} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Hotel"><input required maxLength={255} value={name} onChange={(e) => setName(e.target.value)} className={FIELD} /></Field>
        <Field label="Dirección (opcional)"><input maxLength={255} value={address} onChange={(e) => setAddress(e.target.value)} className={FIELD} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Entrada"><input required type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className={FIELD} /></Field>
          <Field label="Salida"><input required type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className={FIELD} /></Field>
        </div>

        <fieldset className="space-y-3">
          <legend className="mb-1 text-sm font-bold text-black">Habitaciones contratadas</legend>
          {rooms.map((room, i) => {
            const edit = (patch: Partial<AllotmentDraft>) => setRooms((prev) => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)))
            return (
              <div key={i} className="space-y-3 border border-black bg-white p-3">
                <Field label="Tipo">
                  <select value={room.roomType} onChange={(e) => edit({ roomType: e.target.value as RoomType })} className={FIELD}>
                    {Object.entries(ROOMS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Cuántas"><input required type="number" min={1} max={200} value={room.quantity} onChange={(e) => edit({ quantity: e.target.value })} className={FIELD} /></Field>
                  <Field label={`Precio por noche (${room.currency})`}><input inputMode="decimal" value={room.cost} onChange={(e) => edit({ cost: e.target.value })} className={FIELD} /></Field>
                </div>
                <button type="button" onClick={() => setRooms((prev) => prev.filter((_, j) => j !== i))} className={TEXT_BTN}>Quitar</button>
              </div>
            )
          })}
          <button type="button" onClick={() => setRooms((prev) => [...prev, { roomType: "SINGLE", quantity: "1", cost: "", currency: "EUR" }])} className={EDITORIAL_BTN}>
            + Añadir habitaciones
          </button>
        </fieldset>

        {losesRooms && (
          <p role="status" className="border border-[#FF3B00] bg-white p-3 text-sm font-semibold text-black">Has cambiado cuántas habitaciones hay: al guardar se vacía el reparto y tendrás que volver a hacerlo.</p>
        )}
        <FormFooter busy={busy} error={error} label={hotel ? "Guardar" : "Añadir hotel"} onCancel={onClose} />
      </form>
    </Drawer>
  )
}
