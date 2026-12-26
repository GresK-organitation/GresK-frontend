import { apiError, authedFetch, request } from "./client"
import type {
  AgendaEntryResponse,
  AgendaItemType,
  AgendaScope,
  AgendaViewResponse,
  CalendarAccountResponse,
  CalendarProvider,
  CreateAgendaEntryPayload,
} from "./types/agenda"

// ── Crear entrada ─────────────────────────────────────────────────────────────

export async function createAgendaEntry(
  payload: CreateAgendaEntryPayload
): Promise<AgendaEntryResponse> {
  return request<AgendaEntryResponse>("/api/v1/agenda/entries", "Error al crear la entrada", "POST", payload)
}

// ── Obtener entrada por ID ────────────────────────────────────────────────────

export async function getAgendaEntry(id: string): Promise<AgendaEntryResponse> {
  return request<AgendaEntryResponse>(`/api/v1/agenda/entries/${id}`, "Entrada no encontrada")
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
  return request<AgendaEntryResponse>(`/api/v1/agenda/entries/${id}?${qs.toString()}`, "Error al actualizar la entrada", "PUT", payload)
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
    throw await apiError(res, "Error al eliminar la entrada")
  }
}

// ── Completar tarea ───────────────────────────────────────────────────────────

export async function completeAgendaEntry(id: string): Promise<AgendaEntryResponse> {
  return request<AgendaEntryResponse>(`/api/v1/agenda/entries/${id}/complete`, "Error al completar la tarea", "PATCH")
}

// ── Vista unificada ───────────────────────────────────────────────────────────

export async function getAgendaView(
  from: string,
  to: string,
  types?: AgendaItemType[]
): Promise<AgendaViewResponse> {
  const qs = new URLSearchParams({ from, to })
  if (types && types.length > 0) qs.set("types", types.join(","))
  return request<AgendaViewResponse>(`/api/v1/agenda/view?${qs.toString()}`, "Error al cargar la agenda")
}

// ── Calendarios conectados ──────────────────────────────────────────────────

// ── Conexión ──────────────────────────────────────────────────────────────────

export async function getCalendarAuthUrl(provider: CalendarProvider): Promise<string> {
  const res = await authedFetch(`/api/v1/agenda/calendar-sync/${provider}/authorize`)
  if (!res.ok) {
    throw await apiError(res, "Error al obtener URL de autorización")
  }
  const data = await res.json()
  return data.authorizationUrl
}

export async function getCalendarAccounts(): Promise<CalendarAccountResponse[]> {
  const res = await authedFetch("/api/v1/agenda/calendar-sync")
  if (!res.ok) {
    throw await apiError(res, "Error al cargar las cuentas conectadas")
  }
  const accounts: (Omit<CalendarAccountResponse, "provider"> & { provider: string })[] = await res.json()
  return accounts.map((account) => ({ ...account, provider: account.provider.toLowerCase() as CalendarProvider }))
}

export async function syncCalendarNow(id: string): Promise<{ pushedCount: number; pulledCount: number; syncedAt: string }> {
  return request<{ pushedCount: number; pulledCount: number; syncedAt: string }>(`/api/v1/agenda/calendar-sync/${id}/sync-now`, "Error al sincronizar el calendario", "POST")
}

export async function disconnectCalendarAccount(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/agenda/calendar-sync/${id}`, { method: "DELETE" })
  if (!res.ok && res.status !== 204) {
    throw await apiError(res, "Error al desconectar el calendario")
  }
}
