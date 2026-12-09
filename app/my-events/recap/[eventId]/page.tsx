"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { useParams } from "next/navigation"
import {
  Calendar, MapPin, Star,
  Mic2, Volume2, Users, Building2, ListMusic,
  Heart, ChevronDown, CheckCircle,
} from "lucide-react"
import {
  EDITORIAL_BTN,
  EditorialBackLink,
  EditorialShell,
  EmptyBlock,
  SectionHeading,
  SkeletonBlock,
} from "@/components/ui/editorial"
import { useAuth } from "@/lib/auth-context"
import { getEvent, formatGenres, type EventResponse } from "@/lib/api/events"
import {
  getEventReviews, getUserAttendedEvents,
  addReviewLike, removeReviewLike,
  type ReviewResponse, type AttendedEventResponse,
} from "@/lib/api/reviews"

// ── Helpers ───────────────────────────────────────────────────────────────────

const ES_MONTHS = ["ENE","FEB","MAR","ABR","MAY","JUN","JUL","AGO","SEP","OCT","NOV","DIC"]

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  return `${String(d.getUTCDate()).padStart(2,"0")} ${ES_MONTHS[d.getUTCMonth()]}`
}

const CATEGORY_META = [
  { key: "artistRating"   as const, label: "Artista",    Icon: Mic2      },
  { key: "soundRating"    as const, label: "Sonido",     Icon: Volume2   },
  { key: "ambienceRating" as const, label: "Ambiente",   Icon: Users     },
  { key: "venueRating"    as const, label: "Sala",       Icon: Building2 },
  { key: "setlistRating"  as const, label: "Repertorio", Icon: ListMusic },
]

// ── Page ──────────────────────────────────────────────────────────────────────

export default function EventRecapPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { isLoggedIn } = useAuth()

  const [event,       setEvent]       = useState<EventResponse | null>(null)
  const [reviews,     setReviews]     = useState<ReviewResponse[]>([])
  const [myAttended,  setMyAttended]  = useState<AttendedEventResponse | null>(null)
  const [loading,     setLoading]     = useState(true)
  const [showAll,     setShowAll]     = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const [ev, revs, attended] = await Promise.all([
          getEvent(eventId),
          getEventReviews(eventId),
          getUserAttendedEvents(),
        ])
        setEvent(ev)
        setReviews(revs)
        const mine = attended.find((a) => a.eventId === eventId && !a.pending)
        setMyAttended(mine ?? null)
      } catch {
        // handled via null state
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [eventId])

  if (loading) {
    return (
      <EditorialShell>
        <EditorialBackLink href="/my-events" label="Mis eventos" />
        <SkeletonBlock className="h-80" />
      </EditorialShell>
    )
  }

  if (!event) {
    return (
      <EditorialShell>
        <EditorialBackLink href="/my-events" label="Mis eventos" />
        <EmptyBlock title="Evento no encontrado" />
      </EditorialShell>
    )
  }

  // Identify user's review to exclude from community list
  const myReview = myAttended?.reviewId
    ? reviews.find((r) => r.reviewId === myAttended.reviewId) ?? null
    : null
  const communityReviews = reviews.filter((r) => r.reviewId !== myReview?.reviewId)

  const communityAvg = reviews.length > 0
    ? reviews.reduce((acc, r) => acc + r.overallRating, 0) / reviews.length
    : 0

  const imageUrl = event.coverImageUrl ?? "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&q=80"

  return (
    <EditorialShell>
      <EditorialBackLink href="/my-events" label="Mis eventos" />

      {/* Cabecera del evento */}
      <section className="mb-10 border-2 border-black bg-white">
        <div className="relative h-56 w-full border-b-2 border-black bg-black md:h-72">
          <Image src={imageUrl} alt={event.title} fill className="object-cover grayscale" priority />
          <span className="absolute left-0 top-0 bg-white px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
            Asistido
          </span>
        </div>
        <div className="p-5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
            {"//"} {formatGenres(event.genres)}
          </p>
          <h1 className="mt-1 font-sans text-3xl font-black uppercase leading-[0.9] tracking-tighter text-black md:text-5xl">
            {event.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-black" />
              {fmtDate(event.eventDate)}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-black" />
              {event.place ?? event.city ?? "—"}
            </span>
          </div>
        </div>
      </section>

      {/* Tu valoración */}
      {myAttended && myReview ? (
        <section className="mb-10">
          <SectionHeading compact index="01" title="Tu valoración" />
          <div className="border border-black bg-white">
            {/* Nota global + comunidad */}
            <div className="grid grid-cols-2 gap-px border-b border-black bg-black">
              <div className="bg-white p-4">
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">Tu nota</p>
                <p className="mt-1 font-sans text-5xl font-black leading-none tracking-tighter text-black">
                  {myReview.overallRating}
                  <span className="ml-1 font-mono text-sm text-black/40">/5</span>
                </p>
                <div className="mt-2"><Stars value={myReview.overallRating} /></div>
              </div>
              <div className="bg-white p-4">
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">Comunidad</p>
                <p className="mt-1 font-sans text-5xl font-black leading-none tracking-tighter text-black">
                  {communityAvg > 0 ? communityAvg.toFixed(1) : "—"}
                  <span className="ml-1 font-mono text-sm text-black/40">/5</span>
                </p>
                <p className="mt-2 font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                  {reviews.length} valoraciones
                </p>
              </div>
            </div>

            <div className="space-y-5 p-4">
              {myReview.attendanceVerification === "TICKET_VERIFIED" && <VerifiedTag />}

              {communityAvg > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-widest">
                    <span className="text-black">Tú · {myReview.overallRating.toFixed(1)}</span>
                    <span className="text-black/50">Comunidad · {communityAvg.toFixed(1)}</span>
                  </div>
                  <div className="relative h-2 w-full border border-black bg-white">
                    <div
                      className="absolute inset-y-0 left-0 bg-black transition-all duration-700"
                      style={{ width: `${(myReview.overallRating / 5) * 100}%` }}
                    />
                    <div
                      className="absolute top-1/2 h-4 w-0.5 -translate-y-1/2 bg-[#FF3B00]"
                      style={{ left: `${(communityAvg / 5) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Desglose por categoría */}
              <div className="grid gap-px border border-black bg-black sm:grid-cols-2">
                {CATEGORY_META.map(({ key, label, Icon }) => {
                  const userVal = myReview[key]
                  const commVal = communityAvg > 0
                    ? reviews.reduce((acc, r) => acc + r[key], 0) / reviews.length
                    : null
                  return (
                    <div key={key} className="bg-white px-4 py-3">
                      <div className="mb-2 flex items-center gap-1.5">
                        <Icon className="h-3.5 w-3.5 text-[#FF3B00]" />
                        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">{label}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <Stars value={userVal} />
                        {commVal !== null && (
                          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                            com. {commVal.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {myReview.comment && (
                <div className="border border-black bg-[#F4F1EA] p-4">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">Tu comentario</p>
                  <p className="mt-2 font-mono text-sm leading-relaxed text-black">&ldquo;{myReview.comment}&rdquo;</p>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 border-t border-black pt-4">
                <span className="bg-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                  +{myAttended.pointsAwarded} pts ganados
                </span>
                <Link
                  href={`/my-events/${myAttended.ticketId}/review`}
                  className="font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#FF3B00]"
                >
                  [ Editar valoración ]
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="mb-10">
          <EmptyBlock title="Todavía no has valorado este evento" description="Comparte tu experiencia y gana puntos GresK." />
        </section>
      )}

      {/* Comunidad */}
      {communityReviews.length > 0 && (
        <section>
          <SectionHeading
            compact
            index="02"
            title="Lo que dicen los fans"
            note={communityAvg > 0 ? `${communityAvg.toFixed(1)} / 5 · ${reviews.length} reviews` : undefined}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            {(showAll ? communityReviews : communityReviews.slice(0, 4)).map((r) => (
              <ReviewCard key={r.reviewId} review={r} isLoggedIn={isLoggedIn} />
            ))}
          </div>

          {communityReviews.length > 4 && (
            <div className="mt-6 flex justify-center">
              <button onClick={() => setShowAll(!showAll)} className={EDITORIAL_BTN}>
                {showAll ? "[ Ver menos ]" : `[ Ver todas (${communityReviews.length}) ]`}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAll ? "rotate-180" : ""}`} />
              </button>
            </div>
          )}
        </section>
      )}
    </EditorialShell>
  )
}

// ── Piezas ────────────────────────────────────────────────────────────────────

function Stars({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`h-3.5 w-3.5 ${i <= value ? "fill-black text-black" : "fill-black/10 text-black/10"}`} />
      ))}
    </div>
  )
}

function VerifiedTag() {
  return (
    <span className="inline-flex items-center gap-1.5 bg-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
      <CheckCircle className="h-3 w-3 text-[#FF3B00]" />
      Asistencia verificada
    </span>
  )
}

// ── ReviewCard ────────────────────────────────────────────────────────────────

function ReviewCard({ review, isLoggedIn }: { review: ReviewResponse; isLoggedIn: boolean }) {
  const [liked,     setLiked]     = useState(review.likedByCurrentUser)
  const [likeCount, setLikeCount] = useState(review.likeCount)
  const [likeError, setLikeError] = useState(false)
  const [pending,   setPending]   = useState(false)

  const displayName = (review as ReviewResponse & { authorName?: string }).authorName ?? "Fan GresK"
  const avatar      = displayName.substring(0, 1).toUpperCase()
  const date        = new Date(review.createdAt).toLocaleDateString("es-ES", {
    day: "numeric", month: "short", year: "numeric",
  })

  async function handleLike() {
    if (!isLoggedIn) {
      setLikeError(true)
      setTimeout(() => setLikeError(false), 2500)
      return
    }
    if (pending) return
    const wasLiked = liked
    setLiked(!wasLiked)
    setLikeCount((c) => wasLiked ? c - 1 : c + 1)
    setPending(true)
    try {
      const updated = wasLiked
        ? await removeReviewLike(review.reviewId)
        : await addReviewLike(review.reviewId)
      setLiked(updated.likedByCurrentUser)
      setLikeCount(updated.likeCount)
    } catch {
      setLiked(wasLiked)
      setLikeCount((c) => wasLiked ? c + 1 : c - 1)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="border border-black bg-white p-4 transition-colors hover:bg-[#F4F1EA]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center bg-black font-sans text-sm font-black text-white">
            {avatar}
          </div>
          <div>
            {review.authorId ? (
              <Link
                href={`/perfil/${review.authorId}?name=${encodeURIComponent(displayName)}`}
                className="font-sans text-sm font-black uppercase tracking-tight text-black hover:text-[#FF3B00]"
              >
                {displayName}
              </Link>
            ) : (
              <p className="font-sans text-sm font-black uppercase tracking-tight text-black">{displayName}</p>
            )}
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">{date}</p>
          </div>
        </div>
        <Stars value={review.overallRating} />
      </div>

      {review.attendanceVerification === "TICKET_VERIFIED" && (
        <div className="mt-3"><VerifiedTag /></div>
      )}

      {review.comment && (
        <p className="mt-3 font-mono text-sm leading-relaxed text-black/80">&ldquo;{review.comment}&rdquo;</p>
      )}

      <div className="mt-4 flex items-center gap-2 border-t border-black pt-3">
        {likeError && (
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">
            Inicia sesión para dar like
          </p>
        )}
        <button
          onClick={handleLike}
          disabled={pending}
          aria-label={liked ? "Quitar like" : "Dar like"}
          className={`${EDITORIAL_BTN} ml-auto !px-3 !py-1.5 !text-[11px]`}
        >
          <Heart className={`h-3.5 w-3.5 ${liked ? "fill-[#FF3B00] text-[#FF3B00]" : "text-black/40"}`} />
          {likeCount > 0 && <span>{likeCount}</span>}
        </button>
      </div>
    </div>
  )
}
