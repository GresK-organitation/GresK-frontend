import type { PassportLevel } from "./passport"

export interface CreateEventPayload {
  title: string
  genres: string[]       // enum MusicGenre: "ROCK", "INDIE", …
  price: number
  currency: string       // "EUR"
  totalCapacity: number
  eventDate: string      // ISO-8601 con timezone: "2026-05-29T22:00:00Z"
  revealAt?: string
  venueId: string        // recinto del catálogo — la dirección se resuelve desde él
  artistIds?: string[]   // UUIDs de Artist del promotor (opcional)
  flashDealEnabled?: boolean
  flashDealHoursThreshold?: number  // horas antes del evento para activar el descuento (min 1)
  flashDealDiscountPercent?: number // porcentaje de descuento (1–99)
}

export interface DiscountPayload {
  /** Precio rebajado: mayor que 0 y menor que el original. */
  price: number
  /** Horas antes del evento en que empieza; null = ya, o al abrir la venta si sigue en borrador. */
  startsHoursBefore: number | null
  /** Cuánto dura; null = hasta que se quite. */
  durationHours: number | null
}

export interface ArtistSummary {
  id: string
  name: string
  imageUrl: string | null
}

export interface EventResponse {
  id: string
  title: string
  promoterId: string
  status: string
  genres: string[]
  description: string | null
  amount: number
  discountedAmount: number | null
  currency: string
  totalCapacity: number
  availableCapacity: number
  eventDate: string
  revealAt: string | null
  createdAt: string
  venueId: string | null
  street: string | null
  city: string | null
  country: string | null
  place: string | null
  /** Nombre de la sala tal y como lo envía el backend (`place` se rellena a partir de él). */
  venue?: string | null
  latitude: number | null
  longitude: number | null
  coverImageUrl: string | null
  artists: ArtistSummary[]
  flashDealEnabled: boolean | null
  flashDealHoursThreshold: number | null
  flashDealDiscountPercent: number | null
  flashDealApplied: boolean | null
  flashDealPrice: number | null
  flashDealDurationHours: number | null
  flashDealEndsAt: string | null
  earlyAccessEnabled: boolean | null
  earlyAccessMinLevel: string | null
  earlyAccessQuota: number | null
}

export interface UpdateEventPayload {
  title?: string
  description?: string
  genres?: string[]
  venueId?: string        // omitido = no tocar el recinto
  eventDate?: string      // ISO-8601; omitido = no tocar la fecha
  price?: number
  totalCapacity?: number
  artistIds?: string[]
}

export interface EarlyAccessPayload {
  enabled: boolean
  minLevel: PassportLevel
  quota: number
}

export interface CalendarEventResponse {
  id: string
  title: string
  eventDate: string
  status: string
  soldPercentage: number
  genre: string
  city: string | null
  venue: string | null
}

export interface CalendarEventsResponse {
  events: CalendarEventResponse[]
  totalCount: number
}

export interface HeatmapDayResponse {
  date: string
  eventCount: number
  avgOccupationPercentage: number
}

export interface HeatmapResponse {
  year: number
  month: number
  days: HeatmapDayResponse[]
}

export interface TicketPurchaseResponse {
  id: string
  eventId: string
  status: string       // "PURCHASED"
  qrCode: string
  purchasedAt: string  // ISO-8601
  /** `SIMULATED` = demo: no se ha cobrado nada. */
  paymentMode: "SIMULATED" | "LIVE"
}

export interface SalesDayPoint {
  date: string        // YYYY-MM-DD (Europe/Madrid)
  sold: number
  cumulative: number
}

export interface EventSalesTimeline {
  eventId: string
  capacity: number
  totalSold: number
  /** Precio original del evento. Lo cobrado de verdad está en `revenue` y `prices`. */
  unitPrice: number
  currency: string
  eventDate: string | null
  /** Desde la primera venta hasta hoy, con los días sin ventas a 0. Vacío si aún no hay ventas. */
  days: SalesDayPoint[]
  /** Suma de lo que se pagó por cada entrada. */
  revenue: number
  /** Ventas agrupadas por precio pagado, en orden de primera venta. */
  prices: { price: number; firstSoldOn: string; sold: number; revenue: number }[]
}
