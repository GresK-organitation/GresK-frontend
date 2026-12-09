import { authedFetch, ApiException } from "./client"

// ── Tipos ─────────────────────────────────────────────────────────────────────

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
  recurrenceByDay: string[] | null
  recurrenceByMonthDay: number | null
  createdAt: string
  updatedAt: string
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

// ── Crear entrada ─────────────────────────────────────────────────────────────

export async function createAgendaEntry(
  payload: CreateAgendaEntryPayload
): Promise<AgendaEntryResponse> {
  const res = await authedFetch("/api/v1/agenda/entries", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al crear la entrada")
  }
  return res.json()
}

// ── Obtener entrada por ID ────────────────────────────────────────────────────

export async function getAgendaEntry(id: string): Promise<AgendaEntryResponse> {
  const res = await authedFetch(`/api/v1/agenda/entries/${id}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Entrada no encontrada")
  }
  return res.json()
}

// ── Actualizar entrada ────────────────────────────────────────────────────────

export async function updateAgendaEntry(
  id: string,
  payload: Partial<CreateAgendaEntryPayload>,
  scope: AgendaScope = "ALL",
  occurrenceDate?: string
): Promise<AgendaEntryResponse> {
  const qs = new URLSearchParams({ scope })
  if (occurrenceDate) qs.set("occurrenceDate", occurrenceDate)
  const res = await authedFetch(`/api/v1/agenda/entries/${id}?${qs.toString()}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al actualizar la entrada")
  }
  return res.json()
}

// ── Eliminar entrada ──────────────────────────────────────────────────────────

export async function deleteAgendaEntry(
  id: string,
  scope: AgendaScope = "ALL",
  occurrenceDate?: string
): Promise<void> {
  const qs = new URLSearchParams({ scope })
  if (occurrenceDate) qs.set("occurrenceDate", occurrenceDate)
  const res = await authedFetch(`/api/v1/agenda/entries/${id}?${qs.toString()}`, {
    method: "DELETE",
  })
  if (!res.ok && res.status !== 204) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al eliminar la entrada")
  }
}

// ── Completar tarea ───────────────────────────────────────────────────────────

export async function completeAgendaEntry(id: string): Promise<AgendaEntryResponse> {
  const res = await authedFetch(`/api/v1/agenda/entries/${id}/complete`, {
    method: "PATCH",
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al completar la tarea")
  }
  return res.json()
}

// ── Vista unificada ───────────────────────────────────────────────────────────

export async function getAgendaView(
  from: string,
  to: string,
  types?: AgendaItemType[]
): Promise<AgendaViewResponse> {
  const qs = new URLSearchParams({ from, to })
  if (types && types.length > 0) qs.set("types", types.join(","))
  const res = await authedFetch(`/api/v1/agenda/view?${qs.toString()}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar la agenda")
  }
  return res.json()
}
