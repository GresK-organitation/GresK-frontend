"use client"

import { useCallback, useEffect, useState } from "react"
import { getChronicles } from "@/lib/api/trends"
import type { Chronicle } from "@/lib/api/types/trends"
import { getTastemakerFeed } from "@/lib/api/tastemaker"
import type { RecommendationResponse } from "@/lib/api/types/tastemaker"
import { getEventReviews, getFollowingReviews, getUserAttendedEvents } from "@/lib/api/review"
import { getFollowingJournal } from "@/lib/api/journal"
import type { FollowingJournalEntry } from "@/lib/api/types/journal"
import { getFollowing } from "@/lib/api/social"
import type { UserSummary } from "@/lib/api/types/social"
import { getEvent } from "@/lib/api/event"
import { getUserDashboard } from "@/lib/api/user"
import { isRecent, type EventInfo, type FriendReview } from "./model"

const REVIEW_PAGE = 30
const CHRONICLE_PAGE = 12
const CREATOR_PAGE = 10
const CACHE_MS = 10 * 60 * 1000
const FIRST_REVEAL = 6

interface Source<T> {
  rows: T[]
  page: number
  hasMore: boolean
}

export interface InicioData {
  name: string | null
  following: UserSummary[]
  journal: FollowingJournalEntry[]
  reviews: Source<FriendReview>
  /** Reseñas de la comunidad en tus conciertos; solo se piden cuando se acaban las de tu gente. */
  community: { rows: FriendReview[]; loaded: boolean }
  chronicles: Source<Chronicle>
  creators: Source<RecommendationResponse>
  events: Map<string, EventInfo>
  /** Cuándo se entró la vez anterior; null la primera vez. */
  lastVisit: string | null
  failed: string[]
  reveal: number
}

// Se recuerda entre visitas para que al volver de una ficha la lista siga donde estaba.
let cache: { owner: string; at: number; data: InicioData } | null = null

const empty = <T,>(): Source<T> => ({ rows: [], page: 0, hasMore: false })

async function reviewPage(page: number): Promise<FriendReview[]> {
  const { content } = await getFollowingReviews(page, REVIEW_PAGE)
  return content.map((f) => ({
    review: { ...f.review, authorId: f.authorId, authorName: f.authorName },
    authorId: f.authorId,
    authorName: f.authorName ?? "Fan GresK",
    eventTitle: f.eventTitle ?? "Concierto",
    cover: f.eventCoverImage,
  }))
}

/** Sala y fecha de los conciertos recientes (para historias y recuadro). */
async function eventInfo(reviews: FriendReview[]): Promise<Map<string, EventInfo>> {
  const ids = [...new Set(reviews.filter((r) => isRecent(r.review.createdAt)).map((r) => r.review.eventId))]
  const found = await Promise.all(
    ids.map((id) =>
      getEvent(id)
        .then((e) => [id, { place: e.place ?? e.venue ?? e.city, date: e.eventDate }] as const)
        .catch(() => null),
    ),
  )
  return new Map(found.filter((f) => f !== null))
}

function visitKey(owner: string) {
  return `gresk_inicio_visit:${owner}`
}

function takeLastVisit(owner: string): string | null {
  try {
    const previous = localStorage.getItem(visitKey(owner))
    localStorage.setItem(visitKey(owner), new Date().toISOString())
    return previous
  } catch {
    return null
  }
}

async function load(isLoggedIn: boolean, accountId: string | null): Promise<InicioData> {
  const failed: string[] = []
  const safe = async <T,>(label: string, work: Promise<T>, fallback: T): Promise<T> => {
    try {
      return await work
    } catch (error) {
      console.error(`Inicio: ${label}`, error)
      if (!failed.includes(label)) failed.push(label)
      return fallback
    }
  }

  const chronicles = await safe("las noticias", getChronicles({ page: 0, size: CHRONICLE_PAGE }), { content: [], page: 0, size: CHRONICLE_PAGE, total: 0 })
  const base: InicioData = {
    name: null, following: [], journal: [], reviews: empty(), community: { rows: [], loaded: true },
    chronicles: { rows: chronicles.content, page: 1, hasMore: chronicles.total > CHRONICLE_PAGE },
    creators: empty(), events: new Map(), lastVisit: null, failed, reveal: FIRST_REVEAL,
  }
  if (!isLoggedIn || !accountId) return base

  const [name, following, journal, reviews, creators] = await Promise.all([
    getUserDashboard().then((d) => d.name).catch(() => null),
    safe("la gente que sigues", getFollowing(accountId, 0, 100).then((r) => (r.forbidden ? [] : r.users)), []),
    safe("las fotos de tu gente", getFollowingJournal(), []),
    safe("las reseñas", reviewPage(0), []),
    safe("las recomendaciones", getTastemakerFeed(0, CREATOR_PAGE).then((r) => r.content), []),
  ])

  return {
    ...base,
    name,
    following,
    journal,
    reviews: { rows: reviews, page: 1, hasMore: reviews.length === REVIEW_PAGE },
    community: { rows: [], loaded: false },
    creators: { rows: creators, page: 1, hasMore: creators.length === CREATOR_PAGE },
    events: await eventInfo(reviews),
    lastVisit: takeLastVisit(accountId),
  }
}

async function loadCommunity(accountId: string | null): Promise<FriendReview[]> {
  const attended = await getUserAttendedEvents()
  const perEvent = await Promise.all(
    attended.map((e) =>
      getEventReviews(e.eventId)
        .then((reviews) =>
          reviews
            .filter((r) => r.authorId && r.authorId !== accountId && r.comment?.trim())
            .map((review) => ({
              review,
              authorId: review.authorId!,
              authorName: review.authorName ?? "Fan GresK",
              eventTitle: e.title,
              cover: e.coverImageUrl,
            })),
        )
        .catch(() => [] as FriendReview[]),
    ),
  )
  return perEvent.flat()
}

export function useInicioData(isLoggedIn: boolean, accountId: string | null, ready: boolean) {
  const owner = isLoggedIn ? accountId ?? "" : "guest"
  const [data, setData] = useState<InicioData | null>(() =>
    cache && cache.owner === owner && Date.now() - cache.at < CACHE_MS ? cache.data : null,
  )
  const [attempt, setAttempt] = useState(0)
  const [fetching, setFetching] = useState(false)

  useEffect(() => {
    if (!ready) return
    if (cache && cache.owner === owner && Date.now() - cache.at < CACHE_MS) {
      setData(cache.data)
      return
    }
    let cancelled = false
    setData(null)
    load(isLoggedIn, accountId).then((next) => {
      if (cancelled) return
      cache = { owner, at: Date.now(), data: next }
      setData(next)
    })
    return () => {
      cancelled = true
    }
  }, [ready, owner, isLoggedIn, accountId, attempt])

  const update = useCallback((change: (d: InicioData) => InicioData) => {
    setData((current) => {
      if (!current) return current
      const next = change(current)
      if (cache) cache = { ...cache, data: next }
      return next
    })
  }, [])

  const retry = useCallback(() => {
    cache = null
    setAttempt((n) => n + 1)
  }, [])

  const showMore = useCallback(() => update((d) => ({ ...d, reveal: d.reveal + 5 })), [update])

  const fetchMore = useCallback(
    async (kind: "review" | "creator" | "chronicles") => {
      if (!data || fetching) return
      setFetching(true)
      try {
        if (kind === "chronicles") {
          const rows = await getChronicles({ page: data.chronicles.page, size: CHRONICLE_PAGE }).then((r) => r.content).catch(() => [])
          update((d) => ({
            ...d,
            chronicles: {
              rows: [...d.chronicles.rows, ...rows], page: d.chronicles.page + 1,
              hasMore: rows.length === CHRONICLE_PAGE,
            },
          }))
        } else if (kind === "creator") {
          const rows = await getTastemakerFeed(data.creators.page, CREATOR_PAGE).then((r) => r.content).catch(() => [])
          update((d) => ({
            ...d,
            creators: {
              rows: [...d.creators.rows, ...rows], page: d.creators.page + 1,
              hasMore: rows.length === CREATOR_PAGE,
            },
          }))
        } else if (data.reviews.hasMore) {
          const rows = await reviewPage(data.reviews.page).catch(() => [] as FriendReview[])
          update((d) => ({
            ...d,
            reviews: {
              rows: [...d.reviews.rows, ...rows], page: d.reviews.page + 1,
              hasMore: rows.length === REVIEW_PAGE,
            },
          }))
        } else {
          const rows = await loadCommunity(accountId).catch(() => [] as FriendReview[])
          update((d) => ({ ...d, community: { rows, loaded: true } }))
        }
      } finally {
        setFetching(false)
      }
    },
    [data, fetching, update, accountId],
  )

  /** Tras reportar, la entrada desaparece de las historias sin volver a pedirlas. */
  const dropEntry = useCallback(
    (entryId: string) => update((d) => ({ ...d, journal: d.journal.filter((j) => j.entry.entryId !== entryId) })),
    [update],
  )

  return { data, fetching, retry, showMore, fetchMore, dropEntry }
}
