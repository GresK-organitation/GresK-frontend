import { authedFetch, apiError } from "./client"
import { allPages, type PageResponse } from "./page"

// ── Tipos ────────────────────────────────────────────────────────────────────

export interface ReviewResponse {
  reviewId:            string
  eventId:             string
  ticketId:            string
  artistRating:        number
  soundRating:         number
  ambienceRating:      number
  venueRating:         number
  setlistRating:       number
  overallRating:       number
  comment:             string | null
  photoUrl:            string | null
  pointsAwarded:       number
  status:              string
  createdAt:           string
  likeCount:           number
  likedByCurrentUser:  boolean
  authorName?:         string | null
  authorId?:           string | null
  /** Calculado por el backend — no se envía en el body de creación/edición. */
  attendanceVerification: "TICKET_VERIFIED" | "UNVERIFIED"
}

export interface AttendedEventResponse {
  ticketId:          string
  eventId:           string
  title:             string
  venue:             string | null
  coverImageUrl:     string | null
  genre:             string | null
  date:              string | null   // "2026-04-05" ISO local date
  pending:           boolean
  reviewId:          string | null
  overallRating:     number          // 0 when pending
  artistRating:      number
  soundRating:       number
  ambienceRating:    number
  venueRating:       number
  setlistRating:     number
  comment:           string | null
  photoUrl:          string | null
  pointsAwarded:     number
  communityAvgRating: number
  /** La entrada se escaneó en la puerta. Un backend anterior no lo envía. */
  checkedIn?:         boolean
}

/** Reseña de alguien a quien sigues, con autor y evento ya resueltos. */
export interface FollowingReviewResponse {
  review: ReviewResponse
  authorId: string
  authorName: string | null
  eventTitle: string | null
  /** Referencia cruda de la portada (identificador de Cloudinary); usar `photoUrl()`. */
  eventCoverImage: string | null
}

export interface EventRatingStatsResponse {
  reviewCount:       number
  avgOverallRating:  number
  avgArtistRating:   number
  avgSoundRating:    number
  avgAmbienceRating: number
  avgVenueRating:    number
  avgSetlistRating:  number
}

export interface SubmitReviewPayload {
  ticketId:       string
  eventId:        string
  artistRating:   number
  soundRating:    number
  ambienceRating: number
  venueRating:    number
  setlistRating:  number
  comment?:       string
  photoUrl?:      string
}

export interface UpdateReviewPayload {
  artistRating:   number
  soundRating:    number
  ambienceRating: number
  venueRating:    number
  setlistRating:  number
  comment?:       string
  photoUrl?:      string
}

// ── Llamadas ─────────────────────────────────────────────────────────────────

export async function submitReview(payload: SubmitReviewPayload): Promise<ReviewResponse> {
  const res = await authedFetch("/api/v1/reviews", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al enviar la valoración")
  }
  return res.json()
}

export async function updateReview(
  id: string,
  payload: UpdateReviewPayload
): Promise<ReviewResponse> {
  const res = await authedFetch(`/api/v1/reviews/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al actualizar la valoración")
  }
  return res.json()
}

export async function getUserReviews(): Promise<ReviewResponse[]> {
  return allPages<ReviewResponse>(async (page, size) => {
    const res = await authedFetch(`/api/v1/reviews/users/me?page=${page}&size=${size}`)
    if (!res.ok) {
      throw await apiError(res, "Error al cargar valoraciones")
    }
    return res.json() as Promise<PageResponse<ReviewResponse>>
  })
}

export async function getEventReviews(eventId: string): Promise<ReviewResponse[]> {
  return allPages<ReviewResponse>(async (page, size) => {
    const res = await authedFetch(`/api/v1/reviews/events/${eventId}?page=${page}&size=${size}`)
    if (!res.ok) {
      throw await apiError(res, "Error al cargar valoraciones del evento")
    }
    return res.json() as Promise<PageResponse<ReviewResponse>>
  })
}

export async function getEventStats(eventId: string): Promise<EventRatingStatsResponse> {
  const res = await authedFetch(`/api/v1/reviews/events/${eventId}/stats`)
  if (!res.ok) {
    throw await apiError(res, "Error al cargar estadísticas del evento")
  }
  return res.json()
}

export async function getFollowingReviews(page = 0, size = 20): Promise<PageResponse<FollowingReviewResponse>> {
  const res = await authedFetch(`/api/v1/reviews/following?page=${page}&size=${size}`)
  if (!res.ok) {
    throw await apiError(res, "Error al cargar reseñas de tus seguidos")
  }
  return res.json()
}

export async function getUserAttendedEvents(): Promise<AttendedEventResponse[]> {
  return allPages<AttendedEventResponse>(async (page, size) => {
    const res = await authedFetch(`/api/v1/users/me/events?page=${page}&size=${size}`)
    if (!res.ok) {
      throw await apiError(res, "Error al cargar historial de eventos")
    }
    return res.json() as Promise<PageResponse<AttendedEventResponse>>
  })
}

export async function addReviewLike(reviewId: string): Promise<ReviewResponse> {
  const res = await authedFetch(`/api/v1/reviews/${reviewId}/likes`, { method: "POST" })
  if (!res.ok) {
    throw await apiError(res, "Error al dar like")
  }
  return res.json()
}

export async function removeReviewLike(reviewId: string): Promise<ReviewResponse> {
  const res = await authedFetch(`/api/v1/reviews/${reviewId}/likes`, { method: "DELETE" })
  if (!res.ok) {
    throw await apiError(res, "Error al quitar el like")
  }
  return res.json()
}
