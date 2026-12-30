"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { promoteBooking, cancelBooking, checkExclusivity, rescheduleBooking } from "@/lib/api/booking"
import type { BookingResponse, BookingStatus } from "@/lib/api/types/booking"
import { ConflictsNotice } from "@/components/promoter/hold/exclusivity-fields"
import { useLoad } from "@/hooks/use-load"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, EDITORIAL_INPUT } from "@/components/ui/editorial"
import { endOfDay, toDateInput, toInstant } from "@/lib/utils/date-input"

const PROMOTE_LABEL: Partial<Record<BookingStatus, string>> = {
  HOLD_1: "Pasar a Opción 2",
  HOLD_2: "Confirmar",
}

/** Subir de nivel, reprogramar o cancelar una opción. */
export function BookingActions({ booking, onChange, onError }: {
  booking: BookingResponse
  onChange: (booking: BookingResponse) => void
  onError: (message: string | null) => void
}) {
  const [promoting, setPromoting] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const [showReschedule, setShowReschedule] = useState(false)
  const [pickedDate, setNewDate] = useState<string | null>(null)
  const newDate = pickedDate ?? (toDateInput(booking.eventDate))
  const [rescheduling, setRescheduling] = useState(false)
  // Avisa si la fecha elegida choca con otra del artista, sin impedir guardarla. Si la consulta falla, no se avisa.
  const { data: conflicts, loading: checking } = useLoad(`${booking.id}-${pickedDate ?? ""}`, async () =>
    pickedDate
      ? checkExclusivity({
          artistId: booking.artistId,
          venue: {
            venueId: booking.venueId,
            venueName: booking.venueName,
            country: booking.venueCountry,
            region: booking.venueRegion,
            city: booking.venueCity,
            radiusKm: booking.venueRadiusKm,
          },
          eventDate: toInstant(pickedDate),
          daysBefore: booking.exclusivityDaysBefore ?? 0,
          daysAfter: booking.exclusivityDaysAfter ?? 0,
          excludeBookingId: booking.id,
        })
      : [],
  )

  // Pasar a segunda opción necesita una caducidad nueva
  const [showPromote, setShowPromote] = useState(false)
  const [newExpiry, setNewExpiry] = useState("")

  async function handlePromote() {
    if (booking.status === "HOLD_1" && !newExpiry) {
      setShowPromote(true)
      return
    }
    try {
      setPromoting(true)
      onError(null)
      const updated = await promoteBooking(booking.id, booking.status === "HOLD_1"
        ? { targetStatus: "HOLD_2", newHoldExpiresAt: endOfDay(newExpiry) }
        : { targetStatus: "CONFIRMED" })
      onChange(updated)
      setShowPromote(false)
    } catch (e) {
      onError(e instanceof Error ? e.message : "Error al subir de nivel")
    } finally {
      setPromoting(false)
    }
  }

  async function handleCancel() {
    if (!confirm("¿Cancelar esta reserva?")) return
    try {
      setCancelling(true)
      const updated = await cancelBooking(booking.id)
      onChange(updated)
    } catch (e) {
      onError(e instanceof Error ? e.message : "Error al cancelar")
    } finally {
      setCancelling(false)
    }
  }

  async function handleReschedule() {
    if (!newDate) return
    try {
      setRescheduling(true)
      const updated = await rescheduleBooking(booking.id, toInstant(newDate))
      onChange(updated)
      setShowReschedule(false)
    } catch (e) {
      onError(e instanceof Error ? e.message : "Error al reprogramar")
    } finally {
      setRescheduling(false)
    }
  }

  return (
    <>
      {(booking.status === "HOLD_1" || booking.status === "HOLD_2") && (
        <div className="mb-8 flex flex-wrap gap-3">
          {PROMOTE_LABEL[booking.status] && (
            <button onClick={handlePromote} disabled={promoting} className={EDITORIAL_BTN_INVERSE}>
              {promoting && <Loader2 className="h-4 w-4 animate-spin" />}
              {PROMOTE_LABEL[booking.status]?.toUpperCase()}
            </button>
          )}
          <button onClick={() => setShowReschedule((v) => !v)} className={EDITORIAL_BTN}>
            Reprogramar
          </button>
          <button
            onClick={handleCancel}
            disabled={cancelling}
            className="inline-flex items-center justify-center gap-2 border-2 border-[#FF3B00] bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00] transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
          >
            {cancelling && <Loader2 className="h-4 w-4 animate-spin" />}
            Cancelar
          </button>
        </div>
      )}

      {showPromote && booking.status === "HOLD_1" && (
        <div className={`mb-8 p-5 ${EDITORIAL_CARD}`}>
          <label htmlFor="new-expiry" className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            La segunda opción caduca el
          </label>
          <div className="mt-1.5 flex gap-3">
            <input
              id="new-expiry"
              type="date"
              min={toDateInput(new Date())}
              value={newExpiry}
              onChange={(e) => setNewExpiry(e.target.value)}
              className={`flex-1 ${EDITORIAL_INPUT}`}
            />
            <button onClick={handlePromote} disabled={promoting || !newExpiry} className={EDITORIAL_BTN_INVERSE}>
              {promoting ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </div>
      )}

      {showReschedule && (
        <div className={`mb-8 p-5 ${EDITORIAL_CARD}`}>
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            Nueva fecha del evento
          </span>
          <div className="mt-1.5 flex gap-3">
            <input
              aria-label="Fecha nueva"
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className={`flex-1 ${EDITORIAL_INPUT}`}
            />
            <button onClick={handleReschedule} disabled={rescheduling} className={EDITORIAL_BTN_INVERSE}>
              {rescheduling ? "Guardando…" : "Guardar"}
            </button>
          </div>
          <p className="mt-2 font-mono text-[11px] text-black/65">
            Los hitos completados no se ven afectados; los pendientes recalculan su fecha.
          </p>
          {!checking && conflicts && conflicts.length > 0 && (
            <ConflictsNotice conflicts={conflicts}>
              <p className="mt-2 font-mono text-[11px] text-black/65">Puedes guardar la fecha igualmente.</p>
            </ConflictsNotice>
          )}
        </div>
      )}
    </>
  )
}
