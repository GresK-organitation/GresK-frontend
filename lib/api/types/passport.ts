export type PassportLevel = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM"

export type PassportBadgeCode = "FIRST_CONCERT" | "LOCAL_GUARDIAN" | "NOMAD" | "EARLY_DISCOVERER"

export interface PassportStamp {
  id: string
  eventId: string | null
  eventTitle: string
  venueName: string
  venueCity: string
  eventDate: string
  posterUrl: string | null
}

export interface PassportBadge {
  type: PassportBadgeCode
  earnedAt: string
  /** Por qué la ha ganado. */
  criteria: string
}

export interface PassportResponse {
  currentLevel: PassportLevel
  stamps: PassportStamp[]
  /** Solo las ganadas. */
  badges: PassportBadge[]
}

export interface RevokeStampPayload {
  reasonCode: string
  detail?: string
}
