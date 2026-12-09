import { authedFetch, ApiException } from "./client"

// ── Expediente de producción ──────────────────────────────────────────────────

export interface OverviewShow {
  id: string
  name: string
  status: string
  scheduledDate: string | null
  venueName: string | null
  confirmedCapacity: number | null
  venueId: string | null
  linkedEventId: string | null
}

export interface OverviewContract {
  id: string
  referenceNumber: string
  type: string
  status: string
  partyBName: string | null
  feeAmount: number | null
  feeCurrency: string | null
}

export interface OverviewEmail {
  id: string
  subject: string | null
  fromName: string | null
  fromAddress: string
  classification: string | null
  processingStatus: string
  receivedAt: string
}

export interface OverviewInstallment {
  id: string
  contractId: string
  purpose: string
  amount: number
  currency: string
  dueDate: string
  status: string
}

export interface ReadinessRequirement {
  key: string
  label: string
  done: boolean
  /** true = hace falta; false = recomendado (se avisa, no bloquea). */
  required: boolean
}

export interface ShowOverview {
  show: OverviewShow
  contracts: OverviewContract[]
  emails: OverviewEmail[]
  installments: OverviewInstallment[]
  rider: { requiredTotal: number; requiredUnconfirmed: number } | null
  tasks: { id: string; title: string; startAt: string | null }[]
  artists: string[]
  readiness: { nextStatus: string | null; requirements: ReadinessRequirement[] }
}

/** Todo lo que cuelga de una producción en una sola llamada, más lo que le falta para avanzar. */
export async function getShowOverview(showId: string): Promise<ShowOverview> {
  const res = await authedFetch(`/api/v1/shows/${showId}/overview`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "" }))
    throw new ApiException(res.status, body.error ?? "")
  }
  return res.json()
}

// ── Cola "Sin asignar" ────────────────────────────────────────────────────────

/** Se emite en `window` cuando algo entra o sale de la cola, para refrescar el contador del menú. */
export const UNASSIGNED_CHANGED_EVENT = "gresk:unassigned-changed"

export function notifyUnassignedChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(UNASSIGNED_CHANGED_EVENT))
}

export interface UnassignedQueue {
  emails: OverviewEmail[]
  contracts: OverviewContract[]
  emailCount: number
  contractCount: number
}

export async function getUnassigned(): Promise<UnassignedQueue> {
  const res = await authedFetch("/api/v1/unassigned")
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "" }))
    throw new ApiException(res.status, body.error ?? "")
  }
  return res.json()
}

// ── Búsqueda global ───────────────────────────────────────────────────────────

export interface SearchHit {
  id: string
  title: string
  detail: string | null
}

export interface SearchResults {
  shows: SearchHit[]
  artists: SearchHit[]
  contracts: SearchHit[]
  emails: SearchHit[]
}

export async function globalSearch(q: string): Promise<SearchResults> {
  const res = await authedFetch(`/api/v1/search?q=${encodeURIComponent(q)}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "" }))
    throw new ApiException(res.status, body.error ?? "")
  }
  return res.json()
}
