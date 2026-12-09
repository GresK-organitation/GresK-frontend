import { authedFetch, ApiException } from "./client"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type CalendarProvider = "google" | "outlook"
export type CalendarSyncStatus = "CONNECTED" | "DISCONNECTED" | "ERROR" | "TOKEN_EXPIRED"

// ── Response shapes ───────────────────────────────────────────────────────────

export interface CalendarAccountResponse {
  id: string
  provider: CalendarProvider
  status: CalendarSyncStatus
  accountEmail: string | null
  lastError: string | null
  lastSyncedAt: string | null
  connectedAt: string
}

// ── Conexión ──────────────────────────────────────────────────────────────────

export async function getCalendarAuthUrl(provider: CalendarProvider): Promise<string> {
  const res = await authedFetch(`/api/v1/agenda/calendar-sync/${provider}/authorize`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al obtener URL de autorización")
  }
  const data = await res.json()
  return data.authorizationUrl
}

export async function getCalendarAccounts(): Promise<CalendarAccountResponse[]> {
  const res = await authedFetch("/api/v1/agenda/calendar-sync")
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar las cuentas conectadas")
  }
  return res.json()
}

export async function syncCalendarNow(id: string): Promise<CalendarAccountResponse> {
  const res = await authedFetch(`/api/v1/agenda/calendar-sync/${id}/sync-now`, {
    method: "POST",
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al sincronizar el calendario")
  }
  return res.json()
}

export async function disconnectCalendarAccount(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/agenda/calendar-sync/${id}`, { method: "DELETE" })
  if (!res.ok && res.status !== 204) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al desconectar el calendario")
  }
}
