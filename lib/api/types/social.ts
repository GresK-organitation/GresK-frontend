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
