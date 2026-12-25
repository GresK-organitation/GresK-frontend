import { apiError, authedFetch, request } from "./client"
import type { PageResponse } from "./types/page"
import type {
  FollowRequest,
  FollowStats,
  FollowStatus,
  UserListResult,
  UserSearchResult,
  UserSummary,
} from "./types/social"
// ── Búsqueda ─────────────────────────────────────────────────────────────────

export async function searchUsers(q: string, page = 0, size = 20): Promise<UserSearchResult[]> {
  const qs = new URLSearchParams({ q, page: String(page), size: String(size) })
  return request<UserSearchResult[]>(`/api/v1/users/search?${qs.toString()}`, "Error al buscar usuarios")
}

// ── Follow / unfollow ───────────────────────────────────────────────────────

export async function followUser(userId: string): Promise<FollowStatus> {
  const res = await authedFetch(`/api/v1/users/${userId}/follow`, { method: "POST" })
  if (!res.ok) throw await apiError(res, "Error al seguir al usuario")
  const body = await res.json()
  return body.status
}

export async function unfollowUser(userId: string): Promise<void> {
  await request(`/api/v1/users/${userId}/follow`, "Error al dejar de seguir al usuario", "DELETE")
}

// ── Listas de followers / following ─────────────────────────────────────────

export async function getFollowers(userId: string, page = 0, size = 20): Promise<UserListResult> {
  const qs = new URLSearchParams({ page: String(page), size: String(size) })
  const res = await authedFetch(`/api/v1/users/${userId}/followers?${qs.toString()}`)
  if (res.status === 403) return { forbidden: true }
  if (!res.ok) throw await apiError(res, "Error al cargar los seguidores")
  const { content, total }: PageResponse<UserSummary> = await res.json()
  return { forbidden: false, users: content, total }
}

export async function getFollowing(userId: string, page = 0, size = 20): Promise<UserListResult> {
  const qs = new URLSearchParams({ page: String(page), size: String(size) })
  const res = await authedFetch(`/api/v1/users/${userId}/following?${qs.toString()}`)
  if (res.status === 403) return { forbidden: true }
  if (!res.ok) throw await apiError(res, "Error al cargar los seguidos")
  const { content, total }: PageResponse<UserSummary> = await res.json()
  return { forbidden: false, users: content, total }
}

// ── Contadores y relación con un perfil ─────────────────────────────────────

export async function getFollowStats(userId: string): Promise<FollowStats> {
  return request<FollowStats>(`/api/v1/users/${userId}/follow-stats`, "Error al cargar las estadísticas de seguimiento")
}

// ── Solicitudes de follow entrantes ─────────────────────────────────────────

export async function getFollowRequests(page = 0, size = 20): Promise<PageResponse<FollowRequest>> {
  const qs = new URLSearchParams({ page: String(page), size: String(size) })
  return request<PageResponse<FollowRequest>>(`/api/v1/users/me/follow-requests?${qs.toString()}`, "Error al cargar las solicitudes de seguimiento")
}

export async function acceptFollowRequest(requesterId: string): Promise<void> {
  await request(`/api/v1/users/${requesterId}/follow-requests/accept`, "Error al aceptar la solicitud", "POST")
}

export async function rejectFollowRequest(requesterId: string): Promise<void> {
  await request(`/api/v1/users/${requesterId}/follow-requests/reject`, "Error al rechazar la solicitud", "POST")
}

// ── Privacidad de la cuenta ──────────────────────────────────────────────────

/** Si mi cuenta es privada. */
export async function getPrivacy(): Promise<boolean> {
  const { isPrivate } = await request<{ isPrivate: boolean }>("/api/v1/users/me/privacy", "Error al cargar la privacidad de la cuenta")
  return isPrivate
}

export async function setPrivacy(isPrivate: boolean): Promise<void> {
  await request("/api/v1/users/me/privacy", "Error al actualizar la privacidad de la cuenta", "PUT", { isPrivate })
}
