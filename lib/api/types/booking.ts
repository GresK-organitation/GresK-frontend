export type BookingStatus = "HOLD_1" | "HOLD_2" | "CONFIRMED" | "EXPIRED" | "CANCELLED"

export type HoldLevel = "HOLD_1" | "HOLD_2"

export interface VenueInput {
  venueId: string | null
  venueName: string
  country: string
  region: string | null
  city: string
  radiusKm: number | null
}

export interface ExclusivityInput {
  country: string
  region: string | null
  city: string | null
  radiusKm: number | null
  daysBefore: number
  daysAfter: number
}

export type MilestoneType = "PAYMENT" | "LICENSE" | "RIDER_SUBMISSION" | "MARKETING_CAMPAIGN" | "CUSTOM"

export interface MilestoneBlueprint {
  type: MilestoneType
  title: string
  offsetDays: number
}

export interface MilestoneResponse {
  milestoneId: string
  type: MilestoneType
  title: string
  offsetDays: number
  dueDate: string
  status: "PENDING" | "COMPLETED" | "SKIPPED"
  completedAt: string | null
  notes: string | null
}

/** Otra fecha del mismo artista con la que chocaría. */
export interface ExclusivityConflict {
  conflictingBookingId: string
  venueName: string
  eventDate: string
}

export type DaySheetItemType =
  | "LOAD_IN" | "SOUNDCHECK" | "CATERING" | "DOORS" | "SUPPORT_SET" | "HEADLINE_SET" | "CURFEW" | "LOAD_OUT" | "CUSTOM"

/** La hoja de ruta. `showDate` es "2027-03-05" y las horas, "18:30". */
export interface DaySheet {
  showDate: string
  entries: { time: string; type: DaySheetItemType; label: string; notes: string | null }[]
}

export interface BookingResponse {
  id: string
  artistId: string
  artistName: string | null
  venueId: string | null
  venueName: string
  venueCountry: string
  venueRegion: string | null
  venueCity: string
  venueRadiusKm: number | null
  eventDate: string
  status: BookingStatus
  holdExpiresAt: string | null
  milestones: MilestoneResponse[]
  daySheet: DaySheet | null
  exclusivityDaysBefore: number | null
  exclusivityDaysAfter: number | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

/** Las fechas de una sala. */
export interface VenueGanttRow {
  venueId: string | null
  venueName: string
  bars: { bookingId: string; artistName: string | null; start: string; end: string; status: BookingStatus }[]
}

export interface CreateHoldPayload {
  artistId: string
  venue: VenueInput
  eventDate: string
  holdLevel: HoldLevel
  holdExpiresAt: string
  milestoneBlueprints: MilestoneBlueprint[]
  exclusivity: ExclusivityInput
  forceIgnoreConflicts?: boolean
}

export interface ExclusivityCheckPayload {
  artistId: string
  venue: VenueInput
  eventDate: string
  daysBefore: number
  daysAfter: number
  /** La reserva que se está cambiando, para no compararla consigo misma. */
  excludeBookingId?: string
}

export interface GetBookingsFilters {
  from?: string
  to?: string
  status?: BookingStatus
}

export interface GetVenueGanttFilters {
  from: string
  to: string
  venueId?: string
}
