import type { DocumentType } from "./artist"

// ── Giras ─────────────────────────────────────────────────────────────────────

export type TourStatus = "PLANNED" | "ACTIVE" | "COMPLETED" | "CANCELLED"

/** Una fecha de la gira. `showDate` es "2027-03-05". El recinto se copia de la reserva al guardarla. */
export interface TourLeg {
  bookingId: string
  sequenceOrder: number
  showDate: string
  venueName: string
  venueCity: string | null
}

export interface EmergencyContact {
  name: string
  role: string | null
  phone: string
  notes: string | null
}

export type PoiCategory = "RESTAURANT" | "PHARMACY" | "HOSPITAL" | "LAUNDRY" | "OTHER"

export interface PointOfInterest {
  name: string
  category: PoiCategory
  address: string | null
  latitude: number | null
  longitude: number | null
  notes: string | null
}

export interface TourResponse {
  id: string
  promoterId: string
  artistId: string
  name: string
  startDate: string
  endDate: string
  status: TourStatus
  legs: TourLeg[]
  emergencyContacts: EmergencyContact[]
  pointsOfInterest: PointOfInterest[]
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface TourDetailsPayload {
  name: string
  startDate: string
  endDate: string
  notes: string | null
}

export interface CreateTourPayload extends TourDetailsPayload {
  artistId: string
  legs: TourLeg[]
}

export type TourReferenceData = Pick<TourResponse, "emergencyContacts" | "pointsOfInterest">

// ── Libro de gira ─────────────────────────────────────────────────────────────

export interface TourBookTransport {
  type: SegmentType
  departureAt: string
  departureLocation: string
  arrivalAt: string | null
  arrivalLocation: string
  carrierOrOperator: string | null
  segmentCode: string | null
  confirmationReference: string | null
  travelerNames: string[]
}

export interface TourBookDay {
  date: string
  venueName: string
  venueCity: string | null
  schedule: { time: string; type: string; label: string; notes: string | null }[]
  transport: TourBookTransport[]
  /** `null` si esa noche no hay ninguno. */
  hotel: { hotelName: string; hotelAddress: string | null; checkInDate: string; checkOutDate: string } | null
}

/** Se compone en cada consulta. Solo trae los días con concierto. */
export interface TourBookResponse {
  tourId: string
  tourName: string
  artistId: string
  startDate: string
  endDate: string
  emergencyContacts: EmergencyContact[]
  pointsOfInterest: PointOfInterest[]
  /** Documentos que caducan antes de que acabe la gira. */
  documentAlerts: { travelerName: string; documentType: DocumentType; expiryDate: string }[]
  days: TourBookDay[]
}

// ── Grupo de viaje ────────────────────────────────────────────────────────────

/** Músico del artista o persona del equipo de la promotora. */
export type PersonType = "BAND_MEMBER" | "CREW"

export type TravelRole =
  | "MUSICIAN" | "TOUR_MANAGER" | "SOUND_ENGINEER" | "LIGHTING_TECH" | "BACKLINE_TECH"
  | "DRIVER" | "SECURITY" | "MERCH" | "PHOTOGRAPHER" | "OTHER"

export type NeedType = "DIETARY" | "MOBILITY" | "MEDICAL" | "DOCUMENT" | "OTHER"

export type RoomType = "SINGLE" | "DOUBLE" | "TWIN"

/** Los ids son de otras personas del mismo grupo. */
export interface RoomingPreference {
  preferredRoomType: RoomType | null
  preferredRoommateId: string | null
  doNotShareWith: string[]
}

export interface TravelPartyMember {
  /** El suyo dentro del grupo: con él sale en los trayectos y las habitaciones. */
  id: string
  personType: PersonType
  personId: string
  displayName: string
  role: TravelRole
  /** Pueden ser datos de salud. */
  needs: { type: NeedType; description: string }[]
  roomingPreference: RoomingPreference
  /** `false`: sigue en la lista, pero no viaja. */
  active: boolean
}

export interface TravelPartyResponse {
  id: string
  tourId: string
  members: TravelPartyMember[]
  updatedAt: string
}

/** Sin `id`, es alguien nuevo. */
export type TravelPartyMemberPayload = Omit<TravelPartyMember, "id"> & { id?: string }

// ── Trayectos ─────────────────────────────────────────────────────────────────

export type SegmentType = "FLIGHT" | "TRAIN" | "GROUND_TRANSPORT"

export interface ItinerarySegment {
  id: string
  type: SegmentType
  departureAt: string
  departureLocation: string
  arrivalAt: string | null
  arrivalLocation: string
  carrierOrOperator: string | null
  segmentCode: string | null
  confirmationReference: string | null
  seatOrCapacityInfo: string | null
  voucherUrl: string | null
  notes: string | null
  /** Miembros del grupo de viaje. */
  travelerIds: string[]
}

/** Los trayectos vienen por hora de salida. */
export interface ItineraryResponse {
  id: string
  tourId: string
  segments: ItinerarySegment[]
  updatedAt: string
}

/** Sin `id`, es un trayecto nuevo. */
export type ItinerarySegmentPayload = Omit<ItinerarySegment, "id"> & { id?: string }

// ── Hoteles ───────────────────────────────────────────────────────────────────

/** `costAmount` es por habitación y noche. */
export interface RoomAllotment {
  roomType: RoomType
  quantity: number
  costAmount: number
  currency: string
}

export interface RoomAssignment {
  id: string
  roomType: RoomType
  /** Miembros del grupo de viaje. */
  occupantIds: string[]
  roomNumber: string | null
}

/** Una estancia de hotel, con sus habitaciones y quién duerme en cada una. */
export interface RoomingListResponse {
  id: string
  tourId: string
  hotelName: string
  hotelAddress: string | null
  checkInDate: string
  checkOutDate: string
  allotments: RoomAllotment[]
  assignments: RoomAssignment[]
  updatedAt: string
}

export type RoomingListPayload = Pick<
  RoomingListResponse, "hotelName" | "hotelAddress" | "checkInDate" | "checkOutDate" | "allotments"
>

/** Sin `id`, es una habitación que aún no estaba repartida. */
export type RoomAssignmentPayload = Omit<RoomAssignment, "id"> & { id?: string }

// ── Equipo ────────────────────────────────────────────────────────────────────

export interface CrewDocument {
  type: DocumentType
  documentNumber: string
  issuingCountry: string
  /** `null` si no caduca. */
  expiryDate: string | null
}

export interface CrewMemberResponse {
  id: string
  promoterId: string
  name: string
  defaultRole: string
  contactPhone: string | null
  contactEmail: string | null
  documents: CrewDocument[]
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface CrewMemberPayload {
  name: string
  defaultRole: string
  contactPhone: string | null
  contactEmail: string | null
}

/** Cada documento sustituye al de su mismo tipo; los que no se envían se conservan. */
export interface UpdateCrewMemberPayload extends CrewMemberPayload {
  documents: CrewDocument[]
}
