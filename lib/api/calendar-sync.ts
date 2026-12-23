import { authedFetch, apiError } from "./client"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type CalendarProvider = "google" | "outlook"
export type CalendarSyncStatus = "CONNECTED" | "DISCONNECTED" | "ERROR" | "TOKEN_EXPIRED"

// ── Response shapes ───────────────────────────────────────────────────────────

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
  const res = await authedFetch(`/api/v1/agenda/calendar-sync/${id}/sync-now`, {
    method: "POST",
  })
  if (!res.ok) {
    throw await apiError(res, "Error al sincronizar el calendario")
  }
  return res.json()
}

export async function disconnectCalendarAccount(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/agenda/calendar-sync/${id}`, { method: "DELETE" })
  if (!res.ok && res.status !== 204) {
    throw await apiError(res, "Error al desconectar el calendario")
  }
}
