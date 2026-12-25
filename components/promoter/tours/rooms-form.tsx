"use client"

import { useState } from "react"
import { updateRoomAssignments } from "@/lib/api/logistics"
import type { RoomingListResponse, TravelPartyMember } from "@/lib/api/types/logistics"
import { useSubmit } from "@/hooks/use-submit"
import { hasUnwantedPair, ROOMS, roomSlots, toAssignments, withoutRoom, type RoomSlot } from "@/lib/promoter/tours"
import { Drawer, Field, FIELD } from "@/components/promoter/show/expenses/parts"
import { FormFooter } from "./parts"

/** El reparto a mano: una cama por desplegable. Quien ya tiene cama no sale en los demás. */
export function RoomsForm({ hotel, members, onClose, onSaved }: {
  hotel: RoomingListResponse
  members: TravelPartyMember[]
  onClose: () => void
  onSaved: () => void
}) {
  const [slots, setSlots] = useState(() => roomSlots(hotel).map((slot) => ({ ...slot, occupantIds: slot.occupantIds.filter((id) => members.some((m) => m.id === id)) })))
  const { busy, error, submit } = useSubmit()
  const free = withoutRoom(members, slots)
  const edit = (index: number, patch: Partial<RoomSlot>) => setSlots((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)))

  function place(index: number, bed: number, memberId: string) {
    const beds = [...slots[index].occupantIds]
    if (memberId) beds[bed] = memberId
    else beds.splice(bed, 1)
    edit(index, { occupantIds: beds })
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (await submit(() => updateRoomAssignments(hotel.id, toAssignments(slots)), "No se pudo guardar el reparto")) onSaved()
  }

  return (
    <Drawer title={`Reparto en ${hotel.hotelName}`} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <p className="text-sm font-semibold text-black" aria-live="polite">
          {free.length === 0 ? "Todo el grupo tiene cama." : `Sin habitación: ${free.map((m) => m.displayName).join(", ")}`}
        </p>
        {slots.map((slot, i) => {
          // Las camas ocupadas y, si cabe alguien más, una libre.
          const beds = Math.min(slot.occupantIds.length + 1, ROOMS[slot.roomType].capacity)
          return (
            <fieldset key={slot.label} className="space-y-3 border border-black bg-white p-3">
              <legend className="bg-black px-2 py-0.5 text-sm font-bold text-white">{slot.label}</legend>
              {Array.from({ length: beds }, (_, bed) => {
                const current = members.find((m) => m.id === slot.occupantIds[bed])
                return (
                  <select key={bed} aria-label={`${slot.label}, cama ${bed + 1}`} value={current?.id ?? ""} onChange={(e) => place(i, bed, e.target.value)} className={FIELD}>
                    <option value="">Libre</option>
                    {current && <option value={current.id}>{current.displayName}</option>}
                    {free.map((m) => <option key={m.id} value={m.id}>{m.displayName}</option>)}
                  </select>
                )
              })}
              {hasUnwantedPair(slot.occupantIds, members) && <p className="text-sm font-semibold text-[#c42e00]">Han pedido no compartir habitación.</p>}
              {slot.occupantIds.length > 0 && (
                <Field label="Número (opcional)">
                  <input maxLength={20} value={slot.roomNumber} onChange={(e) => edit(i, { roomNumber: e.target.value })} className={FIELD} />
                </Field>
              )}
            </fieldset>
          )
        })}
        <FormFooter busy={busy} error={error} label="Guardar reparto" onCancel={onClose} />
      </form>
    </Drawer>
  )
}
