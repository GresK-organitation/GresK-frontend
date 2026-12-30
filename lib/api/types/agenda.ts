export type AgendaEntryType = "TASK" | "APPOINTMENT" | "REMINDER"

export type AgendaItemType = AgendaEntryType | "GRESK_EVENT"

export type AgendaSource = "AGENDA" | "GRESK_EVENT"

export type RecurrenceFrequency = "DAILY" | "WEEKLY" | "MONTHLY"

export type AgendaScope = "ALL" | "THIS_ONLY" | "THIS_AND_FOLLOWING"

export interface AgendaEntryResponse {
  id: string
  type: AgendaEntryType
  title: string
  description: string | null
  startAt: string | null
  endAt: string | null
  allDay: boolean
  completed: boolean
  color: string | null
  label: string | null
  seriesId: string | null
  reminderMinutesBefore: number | null
  linkedEntityType: "EVENT" | null
  linkedEntityId: string | null
  recurrenceFrequency: RecurrenceFrequency | null
  recurrenceInterval: number | null
  recurrenceCount: number | null
  recurrenceUntil: string | null
  /** Separados por comas: "MONDAY,THURSDAY". */
  recurrenceByDay: string | null
  recurrenceByMonthDay: number | null
  createdAt: string
}

export interface AgendaViewItem {
  id: string
  source: AgendaSource
  type: AgendaItemType
  title: string
  startAt: string | null
  endAt: string | null
  allDay: boolean
  completed: boolean
  color: string | null
  label: string | null
  seriesId: string | null
  reminderMinutesBefore: number | null
  genre: string | null
  city: string | null
  venue: string | null
  soldPercentage: number
}

export interface AgendaViewResponse {
  items: AgendaViewItem[]
}

export interface CreateAgendaEntryPayload {
  type: AgendaEntryType
  title: string
  description?: string | null
  startAt?: string | null
  endAt?: string | null
  allDay?: boolean
  color?: string | null
  label?: string | null
  linkedEntityType?: "EVENT" | null
  linkedEntityId?: string | null
  recurrenceFrequency?: RecurrenceFrequency | null
  recurrenceInterval?: number | null
  recurrenceCount?: number | null
  recurrenceUntil?: string | null
  recurrenceByDay?: string[] | null
  recurrenceByMonthDay?: number | null
  reminderMinutesBefore?: number | null
}

// ── Calendarios conectados ──────────────────────────────────────────────────

export type CalendarProvider = "google" | "outlook"

export type CalendarSyncStatus = "CONNECTED" | "DISCONNECTED" | "ERROR" | "TOKEN_EXPIRED"

export interface CalendarAccountResponse {
  id: string
  provider: CalendarProvider
  status: CalendarSyncStatus
  externalAccountEmail: string | null
  /** Ya viene en castellano y se puede enseñar. */
  lastError: string | null
  lastSyncedAt: string | null
  createdAt: string
}
