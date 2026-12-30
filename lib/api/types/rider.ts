export type RiderItemCategory =
  | "SOUND_PA"
  | "MICROPHONE"
  | "BACKLINE"
  | "LIGHTING"
  | "STAGE"
  | "CATERING"
  | "DRESSING_ROOM"
  | "DIET"
  | "ACCOMMODATION"
  | "TRANSPORT"
  | "OTHER"

export type FulfillmentSource = "UNRESOLVED" | "VENUE_STOCK" | "RENTAL_EXTERNAL" | "ARTIST_PROVIDED"

export type SubstitutionStatus = "PROPOSED" | "APPROVED" | "REJECTED"

export type ProposedBy = "PROMOTER" | "ARTIST_MANAGEMENT"

export interface StageDimensionsData {
  widthMeters: number | null
  depthMeters: number | null
  minHeightMeters: number | null
  powerOutlets: number | null
  hasDrumRiser: boolean
}

export interface StageElementData {
  elementId: string | null
  type: string
  xPercent: number
  yPercent: number
  rotationDegrees: number
  label: string | null
}

export interface StaffMemberData {
  role: string
  name: string
}

export interface RiderLineItemEquivalence {
  proposedAlternative: string
  proposedBy: ProposedBy
  notes: string | null
  status: SubstitutionStatus
}

export interface RiderLineItem {
  id: string
  category: RiderItemCategory
  description: string
  quantity: number
  required: boolean
  attributes: Record<string, string>
  fulfillmentSource: FulfillmentSource
  equivalence: RiderLineItemEquivalence | null
  notes: string | null
}

export interface CreateRiderLineItemPayload {
  category: RiderItemCategory
  description: string
  quantity: number
  required: boolean
  attributes?: Record<string, string>
  notes?: string | null
}

export interface RiderResponse {
  id: string
  artistId: string
  promoterId: string
  name: string
  status: "DRAFT" | "PUBLISHED"
  shareToken: string | null
  soundCheckDurationMinutes: number | null
  soundCheckNotes: string | null
  stageDimensions: StageDimensionsData | null
  stageElements: StageElementData[]
  staff: StaffMemberData[]
  lineItems: RiderLineItem[]
  additionalNotes: string | null
  hospitalityNotes: string | null
  archived: boolean
  createdAt: string
  updatedAt: string
}

/** Lo que ve quien abre el enlace público: sin ids de cuentas ni datos internos. */
export interface PublicRiderResponse
  extends Pick<RiderResponse, "name" | "status" | "soundCheckDurationMinutes" | "soundCheckNotes" | "stageDimensions" | "stageElements"
    | "staff" | "additionalNotes" | "hospitalityNotes" | "updatedAt"> {
  lineItems: (Omit<RiderLineItem, "fulfillmentSource" | "equivalence"> & { approvedAlternative: string | null })[]
}

export interface ChecklistEntryResponse {
  entryId: string
  category: RiderItemCategory
  description: string
  quantity: number
  required: boolean
  confirmed: boolean
  confirmedAt: string | null
  confirmedNotes: string | null
}

export interface ChecklistResponse {
  id: string
  eventId: string
  riderId: string
  completionPercent: number
  items: ChecklistEntryResponse[]
  alertSentAt: string | null
  createdAt: string
  updatedAt: string
  /** Qué ha cambiado en el rider desde que se generó o actualizó el checklist. */
  changes?: { added: string[]; changed: string[]; removed: string[] }
}

export interface PendingRiderResponse {
  eventId: string
  eventTitle: string
  eventDate: string
  riderId: string
  riderName: string
  unconfirmedRequiredCount: number
  totalRequiredCount: number
  completionPercent: number
}

export interface RiderAlertResponse {
  id: string
  promoterId: string
  eventId: string
  riderId: string
  message: string
  read: boolean
  createdAt: string
}

export interface UpdateRiderPayload {
  name?: string | null
  soundCheckDurationMinutes?: number | null
  soundCheckNotes?: string | null
  staff?: StaffMemberData[] | null
  stageDimensions?: StageDimensionsData | null
  stageElements?: StageElementData[] | null
  additionalNotes?: string | null
  hospitalityNotes?: string | null
}

export type RiderTemplate = "rock-band" | "dj-set" | "acoustic-duo"
