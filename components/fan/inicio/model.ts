import type { Chronicle } from "@/lib/api/types/trends"
import type { RecommendationResponse } from "@/lib/api/types/tastemaker"
import type { ReviewResponse } from "@/lib/api/types/review"
import type { FollowingJournalEntry } from "@/lib/api/types/journal"
import type { UserSummary } from "@/lib/api/types/social"

/** Lo publicado en este plazo cuenta como historia y puede salir en "La noche de tu gente". */
const RECENT_MS = 30 * 24 * 60 * 60 * 1000

export interface FriendReview {
  review: ReviewResponse
  authorId: string
  authorName: string
  eventTitle: string
  cover: string | null
}

export interface EventInfo {
  place: string | null
  date: string | null
}

export interface StoryItem {
  key: string
  kind: "review" | "photo" | "video"
  createdAt: string
  title: string
  place: string | null
  date: string | null
  eventId: string | null
  text: string | null
  rating: number | null
  mediaUrl: string | null
  /** Solo en fotos y vídeos del diario: es lo que se puede reportar. */
  entryId: string | null
}

export interface Person {
  id: string
  name: string
  avatarUrl: string | null
  /** De más antiguo a más nuevo, con lo del mismo concierto seguido. */
  items: StoryItem[]
}

/** Las reseñas de tu gente (o de la comunidad) sobre un mismo concierto. */
export interface ReviewGroup {
  eventId: string
  title: string
  cover: string | null
  /** De más nueva a más antigua. */
  reviews: FriendReview[]
  community: boolean
}

export interface Photo {
  id: string
  url: string
  entryId: string
  authorId: string
  authorName: string
  /** Es tuya: no se puede reportar. */
  own?: boolean
}

/** Las fotos de una entrada del diario. */
export interface PhotoSet {
  entryId: string
  eventId: string | null
  title: string
  place: string | null
  notes: string | null
  createdAt: string
  photos: Photo[]
}

export type FeedItem =
  | { kind: "review"; key: string; at: string; group: ReviewGroup }
  | { kind: "creator"; key: string; at: string; recommendation: RecommendationResponse }
  | { kind: "chronicles"; key: string; at: string; chronicles: Chronicle[] }
  | { kind: "photos"; key: string; at: string; set: PhotoSet }

export const isRecent = (iso: string) => Date.now() - new Date(iso).getTime() <= RECENT_MS

export const average = (reviews: FriendReview[]) =>
  reviews.reduce((sum, r) => sum + r.review.overallRating, 0) / reviews.length

export const rating = (value: number) => value.toFixed(1).replace(".", ",")

/** "Ana", "Ana y Leo", "Ana y 2 más". */
export function namesLabel(reviews: FriendReview[]): string {
  const names = [...new Set(reviews.map((r) => r.authorName))]
  if (names.length === 1) return names[0]
  if (names.length === 2) return `${names[0]} y ${names[1]}`
  return `${names[0]} y ${names.length - 1} más`
}

export function ago(iso: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000))
  if (minutes < 60) return "hace un momento"
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `hace ${hours} h`
  const days = Math.floor(hours / 24)
  if (days === 1) return "ayer"
  if (days < 7) return `hace ${days} días`
  if (days < 30) return days < 14 ? "hace 1 semana" : `hace ${Math.floor(days / 7)} semanas`
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
}

export function shortDate(iso: string | null): string | null {
  if (!iso) return null
  return new Date(iso).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" })
}

export function groupByEvent(reviews: FriendReview[], community = false): ReviewGroup[] {
  const groups = new Map<string, ReviewGroup>()
  const sorted = [...reviews].sort((a, b) => b.review.createdAt.localeCompare(a.review.createdAt))
  for (const r of sorted) {
    if (r.review.status === "HIDDEN") continue
    const group = groups.get(r.review.eventId)
    if (group) group.reviews.push(r)
    else {
      groups.set(r.review.eventId, {
        eventId: r.review.eventId, title: r.eventTitle, cover: r.cover, reviews: [r], community,
      })
    }
  }
  return [...groups.values()]
}

/** "La noche de tu gente": el concierto con la reseña con texto más reciente de los últimos 30 días. */
export function pickNight(groups: ReviewGroup[]): ReviewGroup | null {
  return groups.find((g) => g.reviews.some((r) => r.review.comment?.trim() && isRecent(r.review.createdAt))) ?? null
}

/** Solo fotos (los vídeos se ven en las historias), de la entrada más nueva a la más antigua. */
export function photoSets(journal: FollowingJournalEntry[]): PhotoSet[] {
  return journal
    .map(({ entry, authorName }) => ({
      entryId: entry.entryId,
      eventId: entry.eventId,
      title: entry.artistName ?? entry.venueName ?? "Concierto",
      place: entry.artistName ? entry.venueName : entry.city,
      notes: entry.notes?.trim() || null,
      createdAt: entry.createdAt,
      photos: [...entry.media]
        .filter((m) => m.mediaType === "PHOTO" && m.url)
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((m) => ({
          id: m.mediaId, url: m.url, entryId: entry.entryId, authorId: entry.userId, authorName: authorName ?? "Fan GresK",
        })),
    }))
    .filter((s) => s.photos.length > 0)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function buildPeople(params: {
  reviews: FriendReview[]
  journal: FollowingJournalEntry[]
  following: UserSummary[]
  events: Map<string, EventInfo>
}): Person[] {
  const { reviews, journal, following, events } = params
  const people = new Map<string, Person>()

  const person = (id: string, name: string) => {
    let p = people.get(id)
    if (!p) {
      const summary = following.find((u) => u.id === id)
      p = { id, name: summary?.name ?? name, avatarUrl: summary?.avatarUrl ?? null, items: [] }
      people.set(id, p)
    }
    return p
  }

  for (const r of reviews) {
    if (r.review.status === "HIDDEN" || !isRecent(r.review.createdAt)) continue
    const info = events.get(r.review.eventId)
    person(r.authorId, r.authorName).items.push({
      key: `review:${r.review.reviewId}`, kind: "review", createdAt: r.review.createdAt,
      title: r.eventTitle, place: info?.place ?? null, date: info?.date ?? null, eventId: r.review.eventId,
      text: r.review.comment?.trim() || null, rating: r.review.overallRating, mediaUrl: null, entryId: null,
    })
  }

  for (const { entry, authorName } of journal) {
    for (const media of [...entry.media].sort((a, b) => a.displayOrder - b.displayOrder)) {
      if (!media.url) continue
      person(entry.userId, authorName ?? "Fan GresK").items.push({
        key: `media:${media.mediaId}`, kind: media.mediaType === "VIDEO" ? "video" : "photo",
        createdAt: entry.createdAt, title: entry.artistName ?? entry.venueName ?? "Concierto",
        place: entry.artistName ? entry.venueName : entry.city, date: entry.date, eventId: entry.eventId,
        text: entry.notes?.trim() || null, rating: null, mediaUrl: media.url, entryId: entry.entryId,
      })
    }
  }

  // De más antiguo a más nuevo; lo del mismo concierto va junto (se ordena por su primera publicación).
  for (const p of people.values()) {
    const concert = (i: StoryItem) => i.eventId ?? i.entryId ?? i.key
    const first = new Map<string, string>()
    for (const i of p.items) {
      const current = first.get(concert(i))
      if (!current || i.createdAt < current) first.set(concert(i), i.createdAt)
    }
    p.items.sort((a, b) =>
      first.get(concert(a))!.localeCompare(first.get(concert(b))!) ||
      concert(a).localeCompare(concert(b)) ||
      a.createdAt.localeCompare(b.createdAt))
  }

  const latest = (p: Person) => p.items.reduce((max, i) => (i.createdAt > max ? i.createdAt : max), "")
  return [...people.values()].sort((a, b) => latest(b).localeCompare(latest(a)))
}

type Kind = FeedItem["kind"]
/** Nunca más de dos formatos iguales seguidos mientras queden de otros tipos. */
const PATTERN: Kind[] = ["review", "photos", "creator", "review", "chronicles"]

/**
 * Mezcla las colas siguiendo el patrón. Si a una le toca, está vacía y aún tiene páginas, se para ahí
 * y la pide (`needs`): así lo ya pintado no cambia de sitio cuando llega más.
 */
export function mixFeed(
  queues: Record<Kind, FeedItem[]>,
  hasMore: Record<Kind, boolean>,
  limit: number,
): { items: FeedItem[]; needs: Kind | null; ended: boolean } {
  const items: FeedItem[] = []
  const used: Record<Kind, number> = { review: 0, creator: 0, chronicles: 0, photos: 0 }
  const exhausted = (k: Kind) => used[k] >= queues[k].length && !hasMore[k]
  const allDone = () => PATTERN.every(exhausted)

  for (let i = 0; items.length < limit && !allDone(); i++) {
    const kind = PATTERN[i % PATTERN.length]
    if (used[kind] < queues[kind].length) items.push(queues[kind][used[kind]++])
    else if (hasMore[kind]) return { items, needs: kind, ended: false }
  }
  return { items, needs: null, ended: allDone() }
}
