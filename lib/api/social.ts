import { authedFetch, apiError } from "./client"
import type { PageResponse } from "./page"

// ── Tipos ────────────────────────────────────────────────────────────────────

export type FollowStatus = "FOLLOWING" | "REQUEST_PENDING" | "ALREADY_FOLLOWING" | "ALREADY_PENDING"

export interface UserSummary {
  id:        string
  name:      string
  city:      string | null
  avatarUrl: string | null
}

export interface UserSearchResult {
  user:                    UserSummary
  isPrivate:               boolean
  viewerIsFollowing:       boolean
  viewerHasPendingRequest: boolean
}

export interface FollowStats {
  followersCount:          number
  followingCount:          number
  viewerIsFollowing:       boolean
  viewerHasPendingRequest: boolean
  targetFollowsViewer:     boolean
}

export interface FollowRequest {
  requester:   UserSummary
  requestedAt: string
}

/** Lista de followers/following, o `forbidden: true` si el objetivo es una cuenta
 *  privada a la que el usuario autenticado no tiene acceso (403) — pintar como
 *  "contenido no disponible", no como error genérico. */
export type UserListResult =
  | { forbidden: false; users: UserSummary[]; total: number }
  | { forbidden: true }

async function readError(res: Response, fallback: string): Promise<never> {
  throw await apiError(res, fallback)
}

// ── Búsqueda ─────────────────────────────────────────────────────────────────

export async function searchUsers(q: string, page = 0, size = 20): Promise<UserSearchResult[]> {
  const qs = new URLSearchParams({ q, page: String(page), size: String(size) })
  const res = await authedFetch(`/api/v1/users/search?${qs.toString()}`)
  if (!res.ok) await readError(res, "Error al buscar usuarios")
  return res.json()
}

// ── Follow / unfollow ───────────────────────────────────────────────────────

export async function followUser(userId: string): Promise<FollowStatus> {
  const res = await authedFetch(`/api/v1/users/${userId}/follow`, { method: "POST" })
  if (!res.ok) await readError(res, "Error al seguir al usuario")
  const body = await res.json()
  return body.status
}

export async function unfollowUser(userId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/users/${userId}/follow`, { method: "DELETE" })
  if (!res.ok) await readError(res, "Error al dejar de seguir al usuario")
}

// ── Listas de followers / following ─────────────────────────────────────────

export async function getFollowers(userId: string, page = 0, size = 20): Promise<UserListResult> {
  const qs = new URLSearchParams({ page: String(page), size: String(size) })
  const res = await authedFetch(`/api/v1/users/${userId}/followers?${qs.toString()}`)
  if (res.status === 403) return { forbidden: true }
  if (!res.ok) await readError(res, "Error al cargar los seguidores")
  const { content, total }: PageResponse<UserSummary> = await res.json()
  return { forbidden: false, users: content, total }
}

export async function getFollowing(userId: string, page = 0, size = 20): Promise<UserListResult> {
  const qs = new URLSearchParams({ page: String(page), size: String(size) })
  const res = await authedFetch(`/api/v1/users/${userId}/following?${qs.toString()}`)
  if (res.status === 403) return { forbidden: true }
  if (!res.ok) await readError(res, "Error al cargar los seguidos")
  const { content, total }: PageResponse<UserSummary> = await res.json()
  return { forbidden: false, users: content, total }
}

// ── Contadores y relación con un perfil ─────────────────────────────────────

export async function getFollowStats(userId: string): Promise<FollowStats> {
  const res = await authedFetch(`/api/v1/users/${userId}/follow-stats`)
  if (!res.ok) await readError(res, "Error al cargar las estadísticas de seguimiento")
  return res.json()
}

// ── Solicitudes de follow entrantes ─────────────────────────────────────────

export async function getFollowRequests(page = 0, size = 20): Promise<PageResponse<FollowRequest>> {
  const qs = new URLSearchParams({ page: String(page), size: String(size) })
  const res = await authedFetch(`/api/v1/users/me/follow-requests?${qs.toString()}`)
  if (!res.ok) await readError(res, "Error al cargar las solicitudes de seguimiento")
  return res.json()
}

export async function acceptFollowRequest(requesterId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/users/${requesterId}/follow-requests/accept`, { method: "POST" })
  if (!res.ok) await readError(res, "Error al aceptar la solicitud")
}

export async function rejectFollowRequest(requesterId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/users/${requesterId}/follow-requests/reject`, { method: "POST" })
  if (!res.ok) await readError(res, "Error al rechazar la solicitud")
}

// ── Privacidad de la cuenta ──────────────────────────────────────────────────

export async function setPrivacy(isPrivate: boolean): Promise<void> {
  const res = await authedFetch("/api/v1/users/me/privacy", {
    method: "PUT",
    body: JSON.stringify({ isPrivate }),
  })
  if (!res.ok) await readError(res, "Error al actualizar la privacidad de la cuenta")
}
