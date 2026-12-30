import type { BookingResponse } from "@/lib/api/types/booking"
import type {
  ItinerarySegment,
  NeedType,
  PoiCategory,
  RoomAllotment,
  RoomAssignmentPayload,
  RoomingListResponse,
  RoomType,
  SegmentType,
  TourLeg,
  TourResponse,
  TourStatus,
  TravelPartyMember,
  TravelRole,
} from "@/lib/api/types/logistics"

/** Una gira con todo lo que cuelga de ella. */
export interface TourPlan {
  tour: TourResponse
  members: TravelPartyMember[]
  trips: ItinerarySegment[]
  hotels: RoomingListResponse[]
}

// ── Textos ────────────────────────────────────────────────────────────────────

export const TOUR_STATUS: Record<TourStatus, { label: string; tone: "neutral" | "success" | "info" | "error" }> = {
  PLANNED: { label: "Planificada", tone: "info" },
  ACTIVE: { label: "En marcha", tone: "success" },
  COMPLETED: { label: "Terminada", tone: "neutral" },
  CANCELLED: { label: "Cancelada", tone: "error" },
}

export const isClosed = (status: TourStatus) => status === "COMPLETED" || status === "CANCELLED"

export const ROLE_LABELS: Record<TravelRole, string> = {
  MUSICIAN: "Músico",
  TOUR_MANAGER: "Tour manager",
  SOUND_ENGINEER: "Sonido",
  LIGHTING_TECH: "Luces",
  BACKLINE_TECH: "Backline",
  DRIVER: "Conducción",
  SECURITY: "Seguridad",
  MERCH: "Merchandising",
  PHOTOGRAPHER: "Fotografía",
  OTHER: "Otro",
}

export const NEED_LABELS: Record<NeedType, string> = {
  DIETARY: "Comida",
  MOBILITY: "Movilidad",
  MEDICAL: "Salud",
  DOCUMENT: "Documentación",
  OTHER: "Otra",
}

export const SEGMENT_LABELS: Record<SegmentType, string> = {
  FLIGHT: "Vuelo",
  TRAIN: "Tren",
  GROUND_TRANSPORT: "Carretera",
}

export const POI_LABELS: Record<PoiCategory, string> = {
  RESTAURANT: "Restaurante",
  PHARMACY: "Farmacia",
  HOSPITAL: "Hospital",
  LAUNDRY: "Lavandería",
  OTHER: "Otro",
}

export const ROOMS: Record<RoomType, { label: string; capacity: number }> = {
  SINGLE: { label: "Individual", capacity: 1 },
  DOUBLE: { label: "Doble, cama grande", capacity: 2 },
  TWIN: { label: "Doble, dos camas", capacity: 2 },
}

/** El papel en la gira que corresponde al puesto escrito en la ficha de alguien del equipo. */
export function guessRole(position: string): TravelRole {
  const text = position.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
  const known: [RegExp, TravelRole][] = [
    [/manager|produccion/, "TOUR_MANAGER"],
    [/sonido|monitores|foh/, "SOUND_ENGINEER"],
    [/luces|iluminacion/, "LIGHTING_TECH"],
    [/backline/, "BACKLINE_TECH"],
    [/chofer|conduc/, "DRIVER"],
    [/seguridad/, "SECURITY"],
    [/merch/, "MERCH"],
    [/foto/, "PHOTOGRAPHER"],
  ]
  return known.find(([pattern]) => pattern.test(text))?.[1] ?? "OTHER"
}

// ── Fechas ────────────────────────────────────────────────────────────────────

/** "vie, 5 mar 2027" a partir de "2027-03-05". */
export function formatDay(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
}

/** "5 mar – 2 abr 2027". */
export function formatRange(start: string, end: string): string {
  const day = (date: string, year: boolean) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: year ? "numeric" : undefined })
  if (start === end) return day(start, true)
  return `${day(start, start.slice(0, 4) !== end.slice(0, 4))} – ${day(end, true)}`
}

export const nights = (checkIn: string, checkOut: string) => Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000)

/** El valor de un `<input type="datetime-local">` en hora de Madrid, que es la que usa el libro de gira para saber a qué día va cada trayecto. */
export function toMadridTime(instant: string | number): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "short" })
    .format(new Date(instant)).replace(" ", "T")
}

export function fromMadridTime(local: string): string {
  const written = Date.parse(`${local}:00Z`)
  const offset = (at: number) => Date.parse(`${toMadridTime(at)}:00Z`) - at
  // Dos pasos: junto a un cambio de hora, el desfase de la primera estimación puede no ser el bueno.
  return new Date(written - offset(written - offset(written))).toISOString()
}

/** Las fechas de la gira a partir de las reservas elegidas, por orden de calendario. */
export function toLegs(bookings: BookingResponse[], kept: TourLeg[] = []): TourLeg[] {
  return [
    ...kept,
    ...bookings.map((b) => ({ bookingId: b.id, showDate: toMadridTime(b.eventDate).slice(0, 10), venueName: b.venueName, venueCity: b.venueCity })),
  ]
    .sort((a, b) => a.showDate.localeCompare(b.showDate))
    .map((leg, i) => ({ ...leg, sequenceOrder: i + 1 }))
}

/** Los trayectos de cada día de salida. */
export function tripsByDay(trips: ItinerarySegment[]): [day: string, trips: ItinerarySegment[]][] {
  const days = new Map<string, ItinerarySegment[]>()
  for (const trip of trips) {
    const day = toMadridTime(trip.departureAt).slice(0, 10)
    days.set(day, [...(days.get(day) ?? []), trip])
  }
  return [...days]
}

// ── Habitaciones ──────────────────────────────────────────────────────────────

/** Una habitación contratada, con quien duerme en ella o vacía. */
export interface RoomSlot {
  /** `undefined` si nadie duerme en ella todavía. */
  id?: string
  roomType: RoomType
  label: string
  occupantIds: string[]
  roomNumber: string
}

export function roomSlots(hotel: Pick<RoomingListResponse, "allotments" | "assignments">): RoomSlot[] {
  return (Object.keys(ROOMS) as RoomType[]).flatMap((roomType) => {
    const total = hotel.allotments.filter((a) => a.roomType === roomType).reduce((sum, a) => sum + a.quantity, 0)
    const taken = hotel.assignments.filter((a) => a.roomType === roomType)
    return Array.from({ length: total }, (_, i) => ({
      id: taken[i]?.id,
      roomType,
      label: total > 1 ? `${ROOMS[roomType].label} · ${i + 1}` : ROOMS[roomType].label,
      occupantIds: taken[i]?.occupantIds ?? [],
      roomNumber: taken[i]?.roomNumber ?? "",
    }))
  })
}

/** Lo que se guarda: solo las habitaciones con alguien. */
export function toAssignments(slots: RoomSlot[]): RoomAssignmentPayload[] {
  return slots
    .filter((slot) => slot.occupantIds.length > 0)
    .map(({ id, roomType, occupantIds, roomNumber }) => ({ id, roomType, occupantIds, roomNumber: roomNumber.trim() || null }))
}

/** Quienes viajan y no tienen cama en ese hotel. */
export function withoutRoom(members: TravelPartyMember[], rooms: { occupantIds: string[] }[]): TravelPartyMember[] {
  const placed = new Set(rooms.flatMap((r) => r.occupantIds))
  return members.filter((m) => m.active && !placed.has(m.id))
}

/** Si en esa habitación duermen juntas dos personas y una ha pedido no compartir con la otra. */
export function hasUnwantedPair(occupantIds: string[], members: TravelPartyMember[]): boolean {
  return members.some((m) => occupantIds.includes(m.id) && m.roomingPreference.doNotShareWith.some((id) => occupantIds.includes(id)))
}

/** Si al cambiar las habitaciones contratadas el backend vaciará el reparto: cuenta cuántas hay de cada tipo, no su precio. */
export function changesRooms(before: RoomAllotment[], after: RoomAllotment[]): boolean {
  const count = (list: RoomAllotment[], type: RoomType) => list.filter((a) => a.roomType === type).reduce((sum, a) => sum + a.quantity, 0)
  return (Object.keys(ROOMS) as RoomType[]).some((type) => count(before, type) !== count(after, type))
}

/** Lo que cuesta la estancia entera, por moneda. */
export function stayCost(hotel: Pick<RoomingListResponse, "checkInDate" | "checkOutDate" | "allotments">): { currency: string; amount: number }[] {
  const totals = new Map<string, number>()
  for (const { quantity, costAmount, currency } of hotel.allotments) {
    totals.set(currency, (totals.get(currency) ?? 0) + quantity * costAmount * nights(hotel.checkInDate, hotel.checkOutDate))
  }
  return [...totals].filter(([, amount]) => amount > 0).map(([currency, amount]) => ({ currency, amount }))
}

// ── Lo que falta ──────────────────────────────────────────────────────────────

export type TourTab = "libro" | "fechas" | "grupo" | "viajes" | "hoteles" | "contactos"

export interface TourGap {
  tab: TourTab
  title: string
  detail: string
  cta: string
}

const people = (n: number) => (n === 1 ? "1 persona" : `${n} personas`)

/** Qué le falta a una gira para poder salir. Una cerrada ya no avisa de nada. */
export function tourGaps({ tour, members, trips, hotels }: TourPlan): TourGap[] {
  if (isClosed(tour.status)) return []
  const gaps: TourGap[] = []
  if (tour.legs.length === 0) {
    gaps.push({ tab: "fechas", title: "La gira no tiene fechas", detail: "El libro de gira sale de ellas.", cta: "Elegir fechas" })
  }
  const outside = tour.legs.filter((leg) => leg.showDate < tour.startDate || leg.showDate > tour.endDate)
  if (outside.length > 0) {
    gaps.push({
      tab: "fechas", title: "Hay conciertos fuera de la gira", cta: "Ver fechas",
      detail: `${outside.map((leg) => leg.venueName).join(", ")}: antes de que empiece o después de que acabe.`,
    })
  }
  if (!members.some((m) => m.active)) {
    gaps.push({ tab: "grupo", title: "No viaja nadie", detail: "Elige a los músicos y al equipo.", cta: "Añadir personas" })
    return gaps
  }
  const empty = trips.filter((trip) => trip.travelerIds.length === 0)
  if (empty.length > 0) {
    gaps.push({
      tab: "viajes", title: empty.length === 1 ? "Un trayecto sin viajeros" : `${empty.length} trayectos sin viajeros`, cta: "Ver viajes",
      detail: empty.map((trip) => `${trip.departureLocation} → ${trip.arrivalLocation}`).join(", "),
    })
  }
  for (const hotel of hotels) {
    const pending = withoutRoom(members, hotel.assignments).length
    if (pending > 0) {
      gaps.push({ tab: "hoteles", title: `${people(pending)} sin habitación`, detail: `${hotel.hotelName}, ${formatRange(hotel.checkInDate, hotel.checkOutDate)}`, cta: "Repartir" })
    }
  }
  return gaps
}
