// Contrato verificado contra el OpenAPI real del backend (GET /v3/api-docs).

export type ShowStatus =
  | "BORRADOR"
  | "OPCION_HOLD"
  | "CONFIRMADO"
  | "EN_VENTA"
  | "EN_EJECUCION"
  | "FINALIZADO"
  | "LIQUIDADO"
  | "CANCELADO"

export interface VenueBooking {
  venueId: string
  venueName: string
  capacityConfigCode: string
  capacityConfigLabel: string
  confirmedCapacity: number
  street?: string
  city?: string
  country?: string
  latitude?: number
  longitude?: number
}

export interface HoldWindow {
  placedAt: string
  expiresAt: string   // ISO-8601
  expired: boolean
}

export interface CostLineItem {
  category:
    | "VENUE_RENTAL" | "ARTIST_FEES" | "PRODUCTION_TECHNICAL" | "MARKETING"
    | "SECURITY" | "INSURANCE" | "STAFF" | "TICKETING_FEES" | "OTHER"
  label: string
  amount: number
  nature: "FIXED" | "VARIABLE_PER_ATTENDEE"
}

export interface FinancialSimulation {
  costLineItems: CostLineItem[]
  avgTicketPrice: number
  expectedSelloutPercent: number
  currency: string
}

export interface Settlement {
  actualAttendance: number | null
  actualRevenue: number
  actualCosts: number
  netResult: number
  settledAt: string
}

export interface ShowResponse {
  id: string
  promoterId: string
  name: string
  scheduledDate: string | null   // ISO-8601
  status: ShowStatus
  venueBooking: VenueBooking | null
  holdWindow: HoldWindow | null
  financialSimulation: FinancialSimulation | null
  settlement: Settlement | null
  linkedMarketplaceEventId: string | null
  cancellationReason: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateShowPayload {
  name: string
  tentativeDate?: string
}

export interface UpdateShowPayload {
  name: string
  scheduledDate?: string
}

export interface UpdateShowVenuePayload {
  venueId: string
  capacityConfigCode: string
}

export interface SimulateShowPayload {
  costLineItems: CostLineItem[]
  avgTicketPrice: number
  expectedSelloutPercent?: number
  currency: string
}

export interface FinancialViabilityReport {
  totalFixedCosts: number
  variableCostPerAttendee: number
  contributionMarginPerTicket: number
  breakEvenAttendees: number
  breakEvenPercentOfCapacity: number
  projectedAttendance: number
  projectedRevenue: number
  projectedProfit: number
  marginOfSafetyPercent: number
  viable: boolean
}

export type ShowGenre =
  | "ROCK" | "POP" | "TECHNO" | "REGGAETON" | "HIP_HOP" | "HOUSE" | "INDIE"
  | "METAL" | "TRAP" | "JAZZ" | "CLASSICAL" | "FLAMENCO" | "R_AND_B" | "PUNK"
  | "LATIN_JAZZ" | "ELECTRONIC" | "SURPRISE"

// La dirección del listado ya no se puede sobreescribir aquí — se hereda
// siempre del venue que el show tiene seleccionado (PUT /shows/{id}/venue).
export interface ListingDraftPayload {
  genres: ShowGenre[]
  ticketPrice: number
  currency: string
  totalCapacity: number
  description?: string
  artistIds?: string[]
}

export interface DuplicateShowPayload {
  name: string
}

export interface PlaceHoldPayload {
  holdDurationHours: number
}

export interface SettleShowPayload {
  actualAttendance?: number
  actualRevenue: number
  actualCosts: number
}

export interface CancelShowPayload {
  reason?: string
}

export type LogEntryType = "COMMUNICATION" | "DECISION" | "AGREEMENT" | "INCIDENT" | "STATUS_CHANGE" | "NOTE"

export interface ShowLogEntryResponse {
  id: string
  showId: string
  type: LogEntryType
  actor: string
  occurredAt: string
  description: string
  relatedParty: string | null
  attachments: string[]
}

export interface AddLogEntryPayload {
  type: LogEntryType
  actor: string
  description: string
  relatedParty?: string
  attachmentAssetIds?: string[]
}
