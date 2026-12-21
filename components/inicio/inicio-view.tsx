"use client"

import Link from "next/link"
import { Fragment, useEffect, useMemo, useState } from "react"
import { Search } from "lucide-react"
import { AuthModal } from "@/components/auth/auth-modal"
import { SkeletonBlock } from "@/components/ui/editorial"
import type { ReviewResponse } from "@/lib/api/reviews"
import { useAuth } from "@/lib/auth-context"
import { CreatorCard } from "./creator-card"
import { HeroCarousel } from "./hero-carousel"
import { buildPeople, groupByEvent, mixFeed, photoSets, pickNight, type FeedItem, type FriendReview, type Photo } from "./model"
import { PhotoCard } from "./photo-card"
import { ReviewCard } from "./review-card"
import { SeCuentaPortada, SeCuentaTrio } from "./se-cuenta"
import { Stories } from "./stories"
import { useInicioData } from "./use-inicio-data"

let savedScroll = 0

export function InicioView() {
  const { isLoggedIn, accountId } = useAuth()
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])

  const { data, fetching, retry, showMore, fetchMore, dropEntry } = useInicioData(isLoggedIn, accountId, ready)
  const [authOpen, setAuthOpen] = useState(false)

  // La posición se apunta al tocar cualquier enlace (no al hacer scroll: Next sube arriba al navegar).
  useEffect(() => {
    const remember = (e: MouseEvent) => {
      if ((e.target as Element).closest("a:not([target=_blank])")) savedScroll = window.scrollY
    }
    document.addEventListener("click", remember, true)
    return () => document.removeEventListener("click", remember, true)
  }, [])

  const hasData = data !== null
  useEffect(() => {
    if (!hasData || savedScroll <= 0) return
    const target = savedScroll
    savedScroll = 0
    setTimeout(() => window.scrollTo(0, target), 60)
  }, [hasData])

  const people = useMemo(
    () => (data ? buildPeople({ reviews: data.reviews.rows, journal: data.journal, following: data.following, events: data.events }) : []),
    [data],
  )

  const feed = useMemo(() => {
    if (!data) return null
    const friendGroups = groupByEvent(data.reviews.rows)
    const night = pickNight(friendGroups)
    const friendEvents = new Set(friendGroups.map((g) => g.eventId))
    // La comunidad entra cuando ya no quedan reseñas de tu gente, y sin repetir conciertos.
    const community = groupByEvent(data.community.rows, true)
      .filter((g) => !friendEvents.has(g.eventId))
      .sort((a, b) => b.reviews[0].review.likeCount - a.reviews[0].review.likeCount)

    const reviews: FeedItem[] = [...friendGroups.filter((g) => g !== night), ...community].map((group) => ({
      kind: "review", key: `r-${group.eventId}`, at: group.reviews[0].review.createdAt, group,
    }))
    const creators: FeedItem[] = data.creators.rows.map((recommendation) => ({
      kind: "creator", key: `c-${recommendation.id}`, at: recommendation.publishedAt ?? "", recommendation,
    }))

    // Las fotos de un concierto reseñado van en su reseña; el resto, como bloque propio.
    const sets = photoSets(data.journal)
    const photosByEvent = new Map<string, Photo[]>()
    for (const set of sets) {
      if (set.eventId && friendEvents.has(set.eventId)) {
        photosByEvent.set(set.eventId, [...(photosByEvent.get(set.eventId) ?? []), ...set.photos])
      }
    }
    // La primera foto del concierto destacado ya se ve en el recuadro: debajo salen las demás.
    const nightPhotos = night ? photosByEvent.get(night.eventId) ?? [] : []
    const photos: FeedItem[] = sets
      .filter((s) => !s.eventId || !friendEvents.has(s.eventId) || s.eventId === night?.eventId)
      .map((s) => ({ ...s, photos: s.photos.filter((p) => p.id !== nightPhotos[0]?.id) }))
      .filter((s) => s.photos.length > 0)
      .map((set) => ({ kind: "photos", key: `p-${set.entryId}`, at: set.createdAt, set }))

    const more = data.chronicles.rows.slice(3)
    const trios: FeedItem[] = []
    for (let i = 0; i < more.length; i += 3) {
      const chronicles = more.slice(i, i + 3)
      // Un trío incompleto espera a la siguiente página.
      if (chronicles.length < 3 && data.chronicles.hasMore) break
      trios.push({ kind: "chronicles", key: `n-${chronicles[0].id}`, at: chronicles[0].ingestedAt, chronicles })
    }

    const mixed = mixFeed(
      { review: reviews, creator: creators, chronicles: trios, photos },
      {
        review: data.reviews.hasMore || !data.community.loaded,
        creator: data.creators.hasMore,
        chronicles: data.chronicles.hasMore,
        photos: false,
      },
      data.reveal,
    )

    const last = data.lastVisit
    const fresh = last ? mixed.items.filter((i) => i.at > last) : mixed.items
    const old = last ? mixed.items.filter((i) => i.at <= last) : []
    return { ...mixed, night, fresh, old, photosByEvent }
  }, [data])

  const needs = feed?.needs ?? null
  useEffect(() => {
    if (needs && needs !== "photos" && !fetching) fetchMore(needs)
  }, [needs, fetching, fetchMore])

  // El centinela se vuelve a observar tras cada tanda: un observer solo avisa al cambiar la intersección.
  const [sentinel, setSentinel] = useState<HTMLDivElement | null>(null)
  const waiting = !feed || feed.ended || !!needs || fetching
  const reveal = data?.reveal
  useEffect(() => {
    if (!sentinel || waiting) return
    const observer = new IntersectionObserver((entries) => entries[0]?.isIntersecting && showMore(), { rootMargin: "400px" })
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [sentinel, waiting, reveal, showMore])

  const [votes, setVotes] = useState<Record<string, ReviewResponse>>({})
  const withVotes = (r: FriendReview) => (votes[r.review.reviewId] ? { ...r, review: votes[r.review.reviewId] } : r)

  const render = (item: FeedItem, index: number, list: FeedItem[]) => (
    <Fragment key={item.key}>
      {item.kind === "review" ? (
        <ReviewCard
          photos={feed?.photosByEvent.get(item.group.eventId) ?? []}
          onReported={dropEntry}
          group={{ ...item.group, reviews: item.group.reviews.map(withVotes) }}
          onVote={(updated) =>
            setVotes((v) => {
              const original = item.group.reviews.find((r) => r.review.reviewId === updated.reviewId)!.review
              // La respuesta del voto no trae el autor: se conserva el que ya teníamos.
              return { ...v, [updated.reviewId]: { ...original, likeCount: updated.likeCount, likedByCurrentUser: updated.likedByCurrentUser } }
            })
          }
        />
      ) : item.kind === "photos" ? (
        <PhotoCard set={item.set} onReported={dropEntry} />
      ) : item.kind === "creator" ? (
        <CreatorCard recommendation={item.recommendation} />
      ) : (
        <SeCuentaTrio chronicles={item.chronicles} continued={list[index - 1]?.kind === "chronicles"} />
      )}
    </Fragment>
  )

  const cover = data?.chronicles.rows.slice(0, 3) ?? []
  const freshNews = data?.lastVisit ? cover.filter((c) => c.ingestedAt > data.lastVisit!).length : 0

  return (
    <div className="flex flex-col gap-7">
      <header className="flex items-center justify-between gap-3">
        <h1 className="min-w-0 truncate font-sans text-xl! font-black uppercase tracking-tight text-black">
          <span className="text-[#FF3B00]">//</span> {data?.name ? `Hola, ${data.name.split(" ")[0]}` : "Inicio"}
        </h1>
        {isLoggedIn && (
          <Link href="/buscar" aria-label="Buscar personas" className="flex h-11 w-11 shrink-0 items-center justify-center border border-black bg-white text-black!">
            <Search className="h-5 w-5" strokeWidth={2.5} aria-hidden />
          </Link>
        )}
      </header>

      {!data || !feed ? (
        <div className="flex flex-col gap-4" role="status" aria-label="Cargando">
          <SkeletonBlock className="h-20" />
          <SkeletonBlock className="h-72" />
          <SkeletonBlock className="h-48" />
        </div>
      ) : (
        <>
          {data.failed.length > 0 && (
            <div role="alert" className="flex items-center justify-between gap-3 border-2 border-[#FF3B00] bg-white p-3">
              <p className="font-sans text-sm text-black">No hemos podido cargar {data.failed.join(", ")}.</p>
              <button type="button" onClick={retry} className="min-h-11 shrink-0 bg-black px-3.5 font-sans text-[13px] font-bold text-white">
                Reintentar
              </button>
            </div>
          )}

          {isLoggedIn ? (
            <>
              <Stories people={people} owner={accountId ?? ""} onReported={dropEntry} />
              <HeroCarousel
                night={feed.night}
                info={feed.night ? data.events.get(feed.night.eventId) : undefined}
                photo={feed.night ? feed.photosByEvent.get(feed.night.eventId)?.[0] : undefined}
              />
            </>
          ) : (
            <section className="flex flex-col gap-3.5 border-2 border-black bg-black p-5 text-white">
              <h2 className="font-sans text-3xl! font-black uppercase leading-none text-white!">Lo que vive tu gente</h2>
              <p className="font-sans text-[15px] leading-relaxed text-white/85">
                Entra para ver las reseñas y las fotos de la gente que sigues.
              </p>
              <button type="button" onClick={() => setAuthOpen(true)} className="min-h-12 bg-[#FF3B00] font-sans text-[15px] font-black text-black">
                Iniciar sesión
              </button>
              <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
            </section>
          )}

          <SeCuentaPortada chronicles={cover} fresh={freshNews} />

          {feed.fresh.map(render)}

          {data.lastVisit && (
            <div className="border-y-2 border-black py-6 text-center">
              <p className="font-sans text-xl font-black uppercase text-black">Ya estás al día</p>
              {feed.old.length > 0 && <p className="mt-1.5 font-mono text-[11px] uppercase text-black/70">Debajo, lo de antes</p>}
            </div>
          )}

          {feed.old.map(render)}

          {feed.ended ? (
            <div className="py-4 text-center">
              <p className="font-sans text-xl font-black uppercase text-black">Eso es todo</p>
              <Link href="/explora" className="mt-3 inline-flex min-h-11 items-center border border-black bg-white px-4 font-sans text-[13px] font-bold text-black!">
                Descubre artistas en Explora
              </Link>
            </div>
          ) : (
            <>
              <SkeletonBlock />
              <div ref={setSentinel} className="h-1 w-full" aria-hidden />
            </>
          )}
        </>
      )}
    </div>
  )
}
