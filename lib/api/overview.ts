import { request } from "./client"
import type { SearchResults, ShowOverview, UnassignedQueue } from "./types/overview"

/** Todo lo que cuelga de una producción en una sola llamada, más lo que le falta para avanzar. */
export async function getShowOverview(showId: string): Promise<ShowOverview> {
  return request<ShowOverview>(`/api/v1/shows/${showId}/overview`, "")
}

// ── Cola "Sin asignar" ────────────────────────────────────────────────────────

/** Se emite en `window` cuando algo entra o sale de la cola, para refrescar el contador del menú. */
export const UNASSIGNED_CHANGED_EVENT = "gresk:unassigned-changed"

export function notifyUnassignedChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(UNASSIGNED_CHANGED_EVENT))
}

export async function getUnassigned(): Promise<UnassignedQueue> {
  return request<UnassignedQueue>("/api/v1/unassigned", "")
}

export async function globalSearch(q: string): Promise<SearchResults> {
  return request<SearchResults>(`/api/v1/search?q=${encodeURIComponent(q)}`, "")
}
