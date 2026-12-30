export type TastemakerType = "PROMOTER" | "LABEL" | "JOURNALIST" | "LOCAL_ARTIST" | "MEDIA_OUTLET"

export type TastemakerStatus = "VERIFIED" | "REVOKED"

export type RecommendationTargetType = "EVENT" | "ARTIST" | "VENUE" | "CURATED_LIST"

export type RecommendationStatus = "DRAFT" | "PUBLISHED" | "RETRACTED"

export interface TastemakerResponse {
  id: string
  accountId: string
  type: TastemakerType
  displayName: string
  bio: string | null
  status: TastemakerStatus
  createdAt: string
  verifiedAt: string | null
}

export interface InviteTastemakerRequest {
  accountId: string
  type: TastemakerType
  displayName: string
  bio?: string
}

export interface RecommendationResponse {
  id: string
  tastemakerId: string
  targetType: RecommendationTargetType
  targetId: string
  note: string | null
  sponsored: boolean
  sponsorName: string | null
  status: RecommendationStatus
  conflictOfInterest: boolean
  publishedAt: string | null
}

export interface CreateRecommendationRequest {
  targetType: RecommendationTargetType
  targetId: string
  note?: string
  sponsored: boolean
  sponsorName?: string
}
