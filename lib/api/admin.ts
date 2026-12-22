import { authedFetch, apiError } from "@/lib/api/client"
import type { PageResponse } from "@/lib/api/page"

// ── Tipos ────────────────────────────────────────────────────────────────────

/** Fila de los listados de administración: igual para promotoras y para fans. */
export interface AdminAccount {
  id:        string
  email:     string
  name:      string
  city:      string
  status:    string   // "PENDING" | "ACTIVE" | "SUSPENDED" | "DELETED"
  createdAt: string
}

export interface AdminAccountFilters {
  status?: string
  city?:   string
  page?:   number
}

async function listAccounts(path: string, { status, city, page = 0 }: AdminAccountFilters): Promise<PageResponse<AdminAccount>> {
  const params = new URLSearchParams({ page: String(page) })
  if (status) params.set("status", status)
  if (city)   params.set("city",   city)

  const res = await authedFetch(`${path}?${params}`)
  if (!res.ok) throw await apiError(res, "No se pudo completar la acción")
  return res.json()
}

// ── Promoters ────────────────────────────────────────────────────────────────

export function listPromoters(filters: AdminAccountFilters = {}): Promise<PageResponse<AdminAccount>> {
  return listAccounts("/api/v1/admin/promoters", filters)
}

export async function approvePromoter(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/admin/account/${id}/approve`, {
    method: "PATCH",
  })
  if (!res.ok) throw await apiError(res, "No se pudo completar la acción")
}

// ── Users ────────────────────────────────────────────────────────────────────

export function listUsers(filters: AdminAccountFilters = {}): Promise<PageResponse<AdminAccount>> {
  return listAccounts("/api/v1/admin/users", filters)
}

export async function suspendUser(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/admin/account/${id}/suspend`, {
    method: "PATCH",
  })
  if (!res.ok) throw await apiError(res, "No se pudo completar la acción")
}

export async function activateUser(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/admin/promoter/${id}/active`, {
    method: "PATCH",
  })
  if (!res.ok) throw await apiError(res, "No se pudo completar la acción")
}
