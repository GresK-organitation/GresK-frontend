"use client"

import Link from "next/link"
import type { BookingResponse } from "@/lib/api/types/booking"
import { BOOKING_STATUS_LABEL } from "@/lib/promoter/booking-status"
import { formatDay, toMadridTime } from "@/lib/promoter/tours"
import { EDITORIAL_CARD, editorialStatusBadge } from "@/components/ui/editorial"
import { CHECKBOX } from "./parts"

/** Las que pueden formar parte de una gira: vivas y de ese artista. */
export const availableFor = (bookings: BookingResponse[], artistId: string) =>
  bookings
    .filter((b) => b.artistId === artistId && b.status !== "CANCELLED" && b.status !== "EXPIRED")
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate))

/** Las reservas de fecha del artista, para elegir cuáles son de la gira. */
export function BookingPicker({ bookings, selected, onToggle }: {
  bookings: BookingResponse[]
  selected: Set<string>
  onToggle: (bookingId: string) => void
}) {
  if (bookings.length === 0) {
    return (
      <p className={`p-4 text-sm text-black/80 ${EDITORIAL_CARD}`}>
        Este artista no tiene fechas reservadas.{" "}
        <Link href="/promoter/bookings" className="font-semibold underline underline-offset-4">Reservar una fecha</Link>
      </p>
    )
  }
  return (
    <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
      {bookings.map((b) => (
        <li key={b.id}>
          <label className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-[#F4F1EA]">
            <input type="checkbox" checked={selected.has(b.id)} onChange={() => onToggle(b.id)} className={CHECKBOX} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-black">{b.venueName} · {b.venueCity}</span>
              <span className="block text-sm text-black/70">{formatDay(toMadridTime(b.eventDate).slice(0, 10))}</span>
            </span>
            <span className={editorialStatusBadge(b.status === "CONFIRMED" ? "success" : "warning")}>{BOOKING_STATUS_LABEL[b.status]}</span>
          </label>
        </li>
      ))}
    </ul>
  )
}
