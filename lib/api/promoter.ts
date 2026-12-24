import { request } from "./client"
import type { BringThemLead, BringThemLeadFilters, PromoterDashboard, PromoterEvent } from "./types/promoter"

export async function getPromoterDashboard(): Promise<PromoterDashboard> {
  return request<PromoterDashboard>("/api/v1/promoters/me/dashboard", "Error al cargar el dashboard")
}

export async function getPromoterEvents(): Promise<PromoterEvent[]> {
  return request<PromoterEvent[]>("/api/v1/promoters/me/events", "Error al cargar los eventos")
}

/** Artistas con demanda "Bring Them" en la ciudad del promotor (o la indicada). */
export async function getPromoterBringThemLeads(
  filters: BringThemLeadFilters = {},
): Promise<BringThemLead[]> {
  const qs = new URLSearchParams()
  if (filters.citySlug) qs.set("citySlug", filters.citySlug)
  if (filters.minVotes != null) qs.set("minVotes", String(filters.minVotes))
  if (filters.limit != null) qs.set("limit", String(filters.limit))
  const query = qs.toString()
  return request<BringThemLead[]>(`/api/v1/promoters/me/bring-them/demand${query ? `?${query}` : ""}`, "Error al cargar la demanda de Bring Them")
}
