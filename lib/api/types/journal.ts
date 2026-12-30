export type DatePrecision = "EXACT_DATE" | "MONTH" | "YEAR"

export type JournalVisibility = "PRIVATE" | "PUBLIC"

export type MediaType = "PHOTO" | "VIDEO"

export type MusicGenre =
  | "ROCK" | "POP" | "TECHNO" | "REGGAETON" | "HIP_HOP" | "HOUSE" | "INDIE" | "METAL"
  | "TRAP" | "JAZZ" | "CLASSICAL" | "FLAMENCO" | "R_AND_B" | "PUNK" | "LATIN_JAZZ"
  | "ELECTRONIC" | "SURPRISE"

export interface JournalCriterion {
  label: string
  value: number
}

export interface JournalMedia {
  mediaId: string
  mediaType: MediaType
  url: string
  displayOrder: number
  durationSeconds: number | null
}

export interface JournalEntryResponse {
  entryId: string
  userId: string
  artistName: string | null
  artistId: string | null
  date: string
  datePrecision: DatePrecision
  venueName: string | null
  city: string | null
  eventId: string | null
  notes: string | null
  criteria: JournalCriterion[]
  media: JournalMedia[]
  genre: MusicGenre | null
  visibility: JournalVisibility
  source: "MANUAL" | "BULK_IMPORT"
  createdAt: string
  updatedAt: string
}

export interface RatingTemplateResponse {
  suggestions: string[]
}

export interface BulkImportResponse {
  created: JournalEntryResponse[]
  failures: { index: number; reason: string }[]
}

export interface CreateJournalEntryRequest {
  artistName?: string | null
  artistId?: string | null
  date: string
  datePrecision: DatePrecision
  venueName?: string | null
  city?: string | null
  eventId?: string | null
  notes?: string | null
  criteria?: JournalCriterion[]
  genre?: MusicGenre | null
  visibility?: JournalVisibility
}

export interface UpdateJournalEntryRequest extends CreateJournalEntryRequest {
  visibility: JournalVisibility
}

export interface BulkCreateJournalEntriesRequest {
  entries: CreateJournalEntryRequest[]
}

export interface JournalEntryFilters {
  artistId?: string
  genre?: MusicGenre
  dateFrom?: string
  dateTo?: string
  page?: number
  size?: number
}

export interface FollowingJournalEntry {
  entry: JournalEntryResponse
  authorName: string | null
}

export interface ReportedJournalEntry {
  entry: JournalEntryResponse
  authorName: string | null
  reportCount: number
  firstReportedAt: string
}
