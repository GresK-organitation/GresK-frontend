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
  /** Se puede valorar: entró y aún no lo ha hecho. Sin escanear y sin reseña, es `false` y `reviewId` es `null`. */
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
