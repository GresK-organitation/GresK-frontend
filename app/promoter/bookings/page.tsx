"use client"

import { HelpTip } from "@/components/ui/help-tip"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { getBookings } from "@/lib/api/booking"
import type { BookingResponse, BookingStatus } from "@/lib/api/types/booking"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
  editorialStatusBadge,
  editorialTabClass,
} from "@/components/ui/editorial"
import { CreateHoldModal } from "@/components/promoter/create-hold-modal"

const STATUS_LABEL: Record<BookingStatus, string> = {
  HOLD_1: "Opción 1",
  HOLD_2: "Opción 2",
  CONFIRMED: "Confirmado",
  EXPIRED: "Caducada",
  CANCELLED: "Cancelado",
}

const STATUS_STYLE: Record<BookingStatus, string> = {
  HOLD_1: editorialStatusBadge("warning"),
  HOLD_2: editorialStatusBadge("info"),
  CONFIRMED: editorialStatusBadge("success"),
  EXPIRED: editorialStatusBadge("neutral"),
  CANCELLED: editorialStatusBadge("error"),
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
}

const COLUMNS: BookingStatus[] = ["HOLD_1", "HOLD_2", "CONFIRMED", "EXPIRED", "CANCELLED"]

export default function BookingsPage() {
  const router = useRouter()

  const [bookings, setBookings] = useState<BookingResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)

  const [statusFilter, setStatusFilter] = useState<"all" | BookingStatus>("all")

  useEffect(() => {
    load()
  }, [])

  async function load() {
    try {
      setLoading(true)
      setError(null)
      const list = await getBookings()
      setBookings(list)
    } catch {
      setError("No se pudieron cargar las reservas")
    } finally {
      setLoading(false)
    }
  }

  const columns = useMemo(() => {
    const visible = statusFilter === "all" ? COLUMNS : [statusFilter]
    return visible.map((status) => ({
      status,
      items: bookings
        .filter((b) => b.status === status)
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate)),
    }))
  }, [bookings, statusFilter])

  const counts = useMemo(() => {
    const map: Record<BookingStatus, number> = { HOLD_1: 0, HOLD_2: 0, CONFIRMED: 0, EXPIRED: 0, CANCELLED: 0 }
    for (const b of bookings) map[b.status]++
    return map
  }, [bookings])

  return (
    <PromoterPage>
      <EditorialPageTitle
        eyebrow="Panel de promotora"
        title="Reservas de fecha"
        help={<HelpTip term="hold" />}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/promoter/bookings/gantt" className={EDITORIAL_BTN}>
              Ver gantt
            </Link>
            <button onClick={() => setShowCreateModal(true)} className={EDITORIAL_BTN_INVERSE}>
              + Nueva reserva
            </button>
          </div>
        }
      />
      <p className="-mt-4 mb-8 font-mono text-xs text-black/60 sm:-mt-6">
        Reservas provisionales de fecha con artistas (holds), con sus hitos y exclusividad, antes de que el show se convierta en producción
      </p>

      {/* Stats */}
      {!loading && !error && bookings.length > 0 && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {COLUMNS.map((s) => (
            <div key={s} className={`p-4 ${EDITORIAL_CARD}`}>
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">{STATUS_LABEL[s]}</p>
              <p className="mt-1 font-sans text-3xl font-black text-black">{counts[s]}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Filtrar:</span>
        {(["all", ...COLUMNS] as const).map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)} className={editorialTabClass(statusFilter === s)}>
            {s === "all" ? "Todos" : STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <SkeletonBlock className="h-40" />
          <SkeletonBlock className="h-40" />
          <SkeletonBlock className="h-40" />
          <SkeletonBlock className="h-40" />
        </div>
      )}

      {error && <EmptyBlock title={error} />}

      {!loading && !error && bookings.length === 0 && (
        <div className="space-y-4">
          <EmptyBlock title="Sin reservas" description="Crea tu primera reserva de fecha" />
          <div className="text-center">
            <button onClick={() => setShowCreateModal(true)} className={EDITORIAL_BTN_INVERSE}>
              + Crear reserva
            </button>
          </div>
        </div>
      )}

      {!loading && !error && bookings.length > 0 && (
        <div className={`grid gap-4 ${columns.length > 1 ? "md:grid-cols-2 xl:grid-cols-5" : ""}`}>
          {columns.map(({ status, items }) => (
            <div key={status}>
              <div className="mb-3 flex items-center gap-2 border-b-2 border-black pb-2">
                <span className={STATUS_STYLE[status]}>{STATUS_LABEL[status]}</span>
                <span className="font-mono text-xs font-bold text-black/65">{items.length}</span>
              </div>

              {items.length === 0 ? (
                <div className="flex items-center justify-center border border-dashed border-black/40 py-10 font-mono text-[11px] uppercase tracking-widest text-black/65">
                  Sin reservas
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((booking) => (
                    <button
                      key={booking.id}
                      onClick={() => router.push(`/promoter/bookings/${booking.id}`)}
                      className={`w-full p-4 text-left transition-colors hover:bg-[#F4F1EA] ${EDITORIAL_CARD}`}
                    >
                      <h3 className="font-sans text-sm font-black uppercase tracking-tight text-black">
                        {booking.artistName ?? "Artista"}
                      </h3>
                      <p className="mt-1 font-mono text-[11px] text-black/60">
                        {booking.venueId ? (
                          <Link
                            href={`/promoter/venues/${booking.venueId}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-bold text-black underline underline-offset-2 hover:text-[#FF3B00]"
                          >
                            {booking.venueName}
                          </Link>
                        ) : (
                          booking.venueName
                        )}
                        {" — "}{booking.venueCity}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-black/65">{formatDate(booking.eventDate)}</p>
                      {(booking.status === "HOLD_1" || booking.status === "HOLD_2") && booking.holdExpiresAt && (
                        <p className="mt-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00]">
                          Expira {formatDate(booking.holdExpiresAt)}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showCreateModal && (
        <CreateHoldModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false)
            load()
          }}
        />
      )}
    </PromoterPage>
  )
}
