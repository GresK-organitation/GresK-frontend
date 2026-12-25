import { BOOKING_STATUS_LABEL } from "@/lib/promoter/booking-status"
import Link from "next/link"
import { Building2 } from "lucide-react"
import type { BookingResponse, BookingStatus } from "@/lib/api/types/booking"
import { editorialStatusBadge } from "@/components/ui/editorial"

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

export function BookingHeader({ booking }: { booking: BookingResponse }) {
  return (
    <div className="mb-8 border-b-2 border-black pb-4 sm:pb-6">
      <span className={STATUS_STYLE[booking.status]}>{BOOKING_STATUS_LABEL[booking.status]}</span>
      <h1 className="editorial-title mt-3 font-sans text-[1.65rem] font-black uppercase leading-none tracking-tight text-black sm:text-5xl">
        {booking.artistName ?? "Artista"}
      </h1>
      <p className="mt-3 flex flex-wrap items-center gap-1 font-mono text-xs uppercase tracking-widest text-black/60">
        {booking.venueId ? (
          <Link
            href={`/promoter/venues/${booking.venueId}`}
            className="inline-flex items-center gap-1 font-bold text-black underline underline-offset-2 hover:text-[#c42e00]"
          >
            <Building2 className="h-3.5 w-3.5" />
            {booking.venueName}
          </Link>
        ) : (
          booking.venueName
        )}
        {" — "}{booking.venueCity} · {formatDate(booking.eventDate)}
      </p>
    </div>
  )
}
