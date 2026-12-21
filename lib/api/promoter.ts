import { authedFetch, ApiException } from "./client"

// ── Tipos ────────────────────────────────────────────────────────────────────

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

// ── API calls ────────────────────────────────────────────────────────────────

export async function getPromoterDashboard(): Promise<PromoterDashboard> {
  const res = await authedFetch("/api/v1/promoters/me/dashboard")
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar el dashboard")
  }
  return res.json()
}

export async function getPromoterEvents(): Promise<PromoterEvent[]> {
  const res = await authedFetch("/api/v1/promoters/me/events")
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar los eventos")
  }
  return res.json()
}

/** Artistas con demanda "Bring Them" en la ciudad del promotor (o la indicada). */
export async function getPromoterBringThemLeads(
  filters: BringThemLeadFilters = {},
): Promise<BringThemLead[]> {
  const qs = new URLSearchParams()
  if (filters.citySlug) qs.set("citySlug", filters.citySlug)
  if (filters.minVotes != null) qs.set("minVotes", String(filters.minVotes))
  if (filters.limit != null) qs.set("limit", String(filters.limit))
  const query = qs.toString()
  const res = await authedFetch(`/api/v1/promoters/me/bring-them/demand${query ? `?${query}` : ""}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar la demanda de Bring Them")
  }
  return res.json()
}
