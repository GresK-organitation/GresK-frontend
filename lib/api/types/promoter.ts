export interface PromoterDashboard {
  name:           string
  logoUrl:        string | null
  description:    string | null
  street:         string | null
  city:           string | null
  country:        string | null
  musicalGenres:  string[]
  // Stats
  totalRevenue:   number
  totalEvents:    number
  averageRating:  number
  totalAttendees: number
  sellThrough:    number
  activeEvents:   number
  pendingEvents:  number
  avgTicketPrice: number
  // Bring Them ("tráelo a mi ciudad")
  bringThemLeadsInMyCity:      number
  bringThemNewVotesLast7Days:  number
}

export interface BringThemLead {
  artistId:               string
  artistName:             string
  imageUrl:                string | null
  citySlug:                string
  cityDisplayName:         string
  activeCount:             number
  verifiedAttendeeCount:   number
  verifiedAttendeeShare:   number   // 0–1
}

/** Un artista que ha llegado a 25, 50, 100 o 250 votos en una ciudad. */
export interface BringThemMilestone {
  artistId: string
  artistName: string
  citySlug: string
  cityDisplayName: string
  votes: number
  reachedAt: string
}

export interface BringThemLeadFilters {
  citySlug?:  string
  minVotes?:  number
  limit?:     number
}

export interface PromoterEvent {
  id:             string
  showId:         string | null   // el Show de producción que originó este listado, si lo hay
  title:          string
  eventDate:      string   // ISO-8601
  venue:          string | null
  city:           string | null
  status:         string   // "DRAFT" | "PUBLISHED" | "SOLD_OUT" | "CANCELLED" | "FINISHED" | "COMPLETED" | "LAST_MINUTE"
  totalCapacity:  number
  ticketsSold:    number
  revenue:        number
  price:          number   // el que se cobra ahora mismo
  basePrice:      number   // el original, sin descuento
  genre:          string
  coverImageUrl:  string | null
  conversionRate:          number | null
  avgRating:               number
  flashDealEnabled?:       boolean | null
  flashDealHoursThreshold?: number | null
  flashDealDiscountPercent?: number | null
  flashDealApplied?:       boolean | null
  flashDealPrice?:         number | null
  flashDealDurationHours?: number | null
  flashDealEndsAt?:        string | null
}
