"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { CheckCircle, Heart, Star } from "lucide-react"
import { addReviewLike, removeReviewLike, type ReviewResponse } from "@/lib/api/reviews"

interface EventContext {
  eventId: string
  title: string
  coverImageUrl: string | null
}

interface Props {
  review: ReviewResponse
  isLoggedIn: boolean
  /** Cabecera con el evento — se muestra cuando la reseña aparece fuera de la página de ese evento (p.ej. en el carrusel de Inicio). */
  event?: EventContext
  /** "full" = ancho completo, comentario sin truncar (comportamiento original en /events/[id]). "compact" = tarjeta de ancho fijo para carrusel, comentario truncado. */
  variant?: "full" | "compact"
}

export function ReviewHighlightCard({ review, isLoggedIn, event, variant = "full" }: Props) {
  const [liked, setLiked] = useState(review.likedByCurrentUser)
  const [likeCount, setLikeCount] = useState(review.likeCount)
  const [likeError, setLikeError] = useState(false)
  const [pending, setPending] = useState(false)

  const displayName = review.authorName ?? "Fan GresK"
  const avatar = displayName.substring(0, 1).toUpperCase()
  const date = new Date(review.createdAt).toLocaleDateString("es-ES", {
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
    setLikeCount((c) => (wasLiked ? c - 1 : c + 1))
    setPending(true)
    try {
      const updated = wasLiked
        ? await removeReviewLike(review.reviewId)
        : await addReviewLike(review.reviewId)
      setLiked(updated.likedByCurrentUser)
      setLikeCount(updated.likeCount)
    } catch {
      setLiked(wasLiked)
      setLikeCount((c) => (wasLiked ? c + 1 : c - 1))
    } finally {
      setPending(false)
    }
  }

  return (
    <div
      className={`rounded-3xl border border-gray-200 bg-white p-5 transition-all hover:border-black hover:shadow-lg ${
        variant === "compact" ? "w-72 shrink-0 snap-start" : ""
      }`}
    >
      {event && (
        <Link
          href={`/events/${event.eventId}`}
          className="-mx-1 -mt-1 mb-4 flex items-center gap-2 rounded-2xl p-1 transition-colors hover:bg-gray-50"
        >
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-gray-100">
            {event.coverImageUrl && (
              <Image src={event.coverImageUrl} alt={event.title} fill className="object-cover grayscale" />
            )}
          </div>
          <p className="truncate text-xs font-bold text-black">{event.title}</p>
        </Link>
      )}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-sm font-black text-white">
            {avatar}
          </div>
          <div>
            {review.authorId ? (
              <Link
                href={`/perfil/${review.authorId}?name=${encodeURIComponent(displayName)}`}
                className="text-sm font-bold text-black hover:underline"
              >
                {displayName}
              </Link>
            ) : (
              <p className="text-sm font-bold text-black">{displayName}</p>
            )}
            <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-500">{date}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <Star
              key={i}
              className={`h-3.5 w-3.5 ${i <= review.overallRating ? "fill-black text-black" : "fill-gray-200 text-gray-200"}`}
            />
          ))}
        </div>
      </div>
      {review.attendanceVerification === "TICKET_VERIFIED" && (
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-black px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
          <CheckCircle className="h-3 w-3" />
          Asistencia verificada
        </span>
      )}
      {review.comment && (
        <p className={`mt-3 text-sm leading-relaxed text-gray-700 ${variant === "compact" ? "line-clamp-3" : ""}`}>
          &ldquo;{review.comment}&rdquo;
        </p>
      )}
      <div className="mt-4 flex items-center justify-between gap-2">
        {likeError ? (
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
            Inicia sesión para dar like
          </p>
        ) : (
          <span />
        )}
        <button
          onClick={handleLike}
          disabled={pending}
          aria-label={liked ? "Quitar like" : "Dar like"}
          className="ml-auto flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-black transition-all hover:border-black disabled:opacity-50"
        >
          <Heart className={`h-3.5 w-3.5 transition-all ${liked ? "fill-black text-black" : "text-gray-400"}`} />
          {likeCount > 0 && <span>{likeCount}</span>}
        </button>
      </div>
    </div>
  )
}
