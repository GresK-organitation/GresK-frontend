"use client"

import { useLoad } from "@/hooks/use-load"
import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { getBooking } from "@/lib/api/booking"
import type { BookingResponse } from "@/lib/api/types/booking"
import { createShow, SHOW_DRAFT_STORAGE_KEY } from "@/lib/api/show"
import { EditorialBackLink, EmptyBlock, PromoterPage, SkeletonBlock } from "@/components/ui/editorial"
import { BookingActions } from "@/components/promoter/booking/booking-actions"
import { BookingHeader } from "@/components/promoter/booking/booking-header"
import { BookingMilestones } from "@/components/promoter/booking/booking-milestones"
import { DaySheetEditor } from "@/components/promoter/booking/day-sheet-editor"

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const { data: booking, loading, error: loadError, setData } = useLoad(id, () => getBooking(id))
  const setBooking = (updated: BookingResponse) => setData(() => updated)
  const [actionError, setError] = useState<string | null>(null)
  const error = loadError ? "No se pudo cargar la reserva" : actionError

  const [creatingShow, setCreatingShow] = useState(false)

  async function handleCreateProduction() {
    if (!booking) return
    setCreatingShow(true)
    setError(null)
    try {
      const show = await createShow({
        name: `${booking.artistName ?? "Show"} · ${booking.venueName}`,
        tentativeDate: booking.eventDate,
      })
      try { localStorage.setItem(SHOW_DRAFT_STORAGE_KEY, show.id) } catch { /* localStorage no disponible */ }
      router.push("/promoter/new-event")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al crear la producción")
      setCreatingShow(false)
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

  if (error && !booking) {
    return (
      <PromoterPage>
        <EditorialBackLink href="/promoter/bookings" label="RESERVAS" />
        <EmptyBlock title={error} />
      </PromoterPage>
    )
  }

  if (!booking) return null

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/bookings" label="RESERVAS DE FECHA" />

      <BookingHeader booking={booking} />

      {booking.status === "CONFIRMED" && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-black bg-black p-5 text-white">
          <div>
            <p className="font-sans text-sm font-black uppercase tracking-tight">Fecha confirmada, lista para producir</p>
            <p className="mt-1 font-mono text-[11px] text-white/60">Crea la producción con el artista y la fecha ya cargados.</p>
          </div>
          <button
            onClick={handleCreateProduction}
            disabled={creatingShow}
            className="inline-flex shrink-0 items-center justify-center gap-2 border-2 border-white bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
          >
            {creatingShow && <Loader2 className="h-4 w-4 animate-spin" />}
            Crear producción
          </button>
        </div>
      )}

      {error && (
        <p className="mb-4 border border-[#FF3B00] bg-white px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">
          {error}
        </p>
      )}

      <BookingActions booking={booking} onChange={setBooking} onError={setError} />

      <BookingMilestones booking={booking} onChange={setBooking} />

      <DaySheetEditor booking={booking} onChange={setBooking} />
    </PromoterPage>
  )
}
