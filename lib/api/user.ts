import { request } from "./client"
import type { UpdateUserProfilePayload, UserDashboardResponse } from "./types/user"

// ── Llamadas ─────────────────────────────────────────────────────────────────

export async function getUserDashboard(): Promise<UserDashboardResponse> {
  return request<UserDashboardResponse>("/api/v1/users/me/dashboard", "Error al cargar el dashboard")
}

export async function updateUserProfile(payload: UpdateUserProfilePayload): Promise<void> {
  await request("/api/v1/users/me", "Error al actualizar el perfil", "PUT", payload)
}
