import { request } from "./client"
import { allPages } from "./page"
import type { PageResponse } from "./types/page"
import type {
  AttendedEventResponse,
  EventRatingStatsResponse,
  FollowingReviewResponse,
  ReviewResponse,
  SubmitReviewPayload,
  UpdateReviewPayload,
} from "./types/review"

// ── Llamadas ─────────────────────────────────────────────────────────────────

export async function submitReview(payload: SubmitReviewPayload): Promise<ReviewResponse> {
  return request<ReviewResponse>("/api/v1/reviews", "Error al enviar la valoración", "POST", payload)
}

export async function updateReview(
  id: string,
  payload: UpdateReviewPayload
): Promise<ReviewResponse> {
  return request<ReviewResponse>(`/api/v1/reviews/${id}`, "Error al actualizar la valoración", "PUT", payload)
}

export async function getUserReviews(): Promise<ReviewResponse[]> {
  return allPages<ReviewResponse>(async (page, size) => {
    return request<PageResponse<ReviewResponse>>(`/api/v1/reviews/users/me?page=${page}&size=${size}`, "Error al cargar valoraciones")
  })
}

export async function getEventReviews(eventId: string): Promise<ReviewResponse[]> {
  return allPages<ReviewResponse>(async (page, size) => {
    return request<PageResponse<ReviewResponse>>(`/api/v1/reviews/events/${eventId}?page=${page}&size=${size}`, "Error al cargar valoraciones del evento")
  })
}

export async function getEventStats(eventId: string): Promise<EventRatingStatsResponse> {
  return request<EventRatingStatsResponse>(`/api/v1/reviews/events/${eventId}/stats`, "Error al cargar estadísticas del evento")
}

export async function getFollowingReviews(page = 0, size = 20): Promise<PageResponse<FollowingReviewResponse>> {
  return request<PageResponse<FollowingReviewResponse>>(`/api/v1/reviews/following?page=${page}&size=${size}`, "Error al cargar reseñas de tus seguidos")
}

export async function getUserAttendedEvents(): Promise<AttendedEventResponse[]> {
  return allPages<AttendedEventResponse>(async (page, size) => {
    return request<PageResponse<AttendedEventResponse>>(`/api/v1/users/me/events?page=${page}&size=${size}`, "Error al cargar historial de eventos")
  })
}

export async function addReviewLike(reviewId: string): Promise<ReviewResponse> {
  return request<ReviewResponse>(`/api/v1/reviews/${reviewId}/likes`, "Error al dar like", "POST")
}

export async function removeReviewLike(reviewId: string): Promise<ReviewResponse> {
  return request<ReviewResponse>(`/api/v1/reviews/${reviewId}/likes`, "Error al quitar el like", "DELETE")
}
