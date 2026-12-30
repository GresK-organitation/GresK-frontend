export type FeedSourceStatus = "PENDING_APPROVAL" | "APPROVED" | "REJECTED"

export interface FeedSource {
  id: string
  name: string
  feedUrl: string
  sourceUrl: string | null
  status: FeedSourceStatus
  requestedAt: string
  reviewedAt: string | null
  lastFetchedAt: string | null
}

export interface CreateFeedSourcePayload {
  name: string
  feedUrl: string
  sourceUrl?: string
}

export interface Chronicle {
  id: string
  title: string
  excerpt: string
  link: string
  sourceName: string
  sourceUrl: string | null
  originalPublishedAt: string
  ingestedAt: string
  /** Portada del artículo; el backend aún no la guarda (se añadirá junto con la ingesta). */
  imageUrl?: string | null
}

export interface ArtistMostReviewed {
  artistId: string
  artistName: string
  reviewCount: number
}

export interface ArtistTopRated {
  artistId: string
  artistName: string
  avgRating: number
  reviewCount: number
}

export interface VenueMostVisited {
  venueName: string
  attendeeCount: number
  eventCount: number
}

export interface GenreTrending {
  genre: string
  currentCount: number
  previousCount: number
  growthPercent: number
}

export interface EventMostDiscussed {
  eventId: string
  eventTitle: string
  reviewCount: number
}

export interface EventHighestSellThrough {
  eventId: string
  eventTitle: string
  sellThroughPercent: number
}
