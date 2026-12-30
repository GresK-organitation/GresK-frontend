import type { BookingStatus } from "@/lib/api/types/booking"

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  HOLD_1: "Opción 1",
  HOLD_2: "Opción 2",
  CONFIRMED: "Confirmada",
  EXPIRED: "Caducada",
  CANCELLED: "Cancelada",
}
