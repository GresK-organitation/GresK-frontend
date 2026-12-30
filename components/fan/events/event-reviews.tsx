"use client"

import { useState } from "react"
import Link from "next/link"
import { addReviewLike, removeReviewLike } from "@/lib/api/review"
import type { ReviewResponse } from "@/lib/api/types/review"
import { SHEET_BTN, SheetSection } from "./shared"

const FIRST = 3

/** Reseñas de los demás, ya ordenadas: primero la gente que sigues. */
export function EventReviews({ reviews, following }: { reviews: ReviewResponse[]; following: ReadonlySet<string> }) {
  const [all, setAll] = useState(false)
  return (
    <SheetSection title="Lo que dice la gente">
      <ul className="flex flex-col gap-2.5">
        {(all ? reviews : reviews.slice(0, FIRST)).map((r) => (
          <ReviewItem key={r.reviewId} review={r} followed={!!r.authorId && following.has(r.authorId)} />
        ))}
      </ul>
      {reviews.length > FIRST && !all && (
        <button type="button" onClick={() => setAll(true)} className={SHEET_BTN}>Ver las {reviews.length} reseñas</button>
      )}
    </SheetSection>
  )
}

function ReviewItem({ review, followed }: { review: ReviewResponse; followed: boolean }) {
  const [liked, setLiked] = useState(review.likedByCurrentUser)
  const [likes, setLikes] = useState(review.likeCount)
  const [busy, setBusy] = useState(false)
  const name = review.authorName ?? "Fan GresK"
  const verified = review.attendanceVerification === "TICKET_VERIFIED"

  async function vote() {
    const before = { liked, likes }
    setBusy(true)
    setLiked(!liked)
    setLikes(likes + (liked ? -1 : 1))
    try {
      const updated = await (liked ? removeReviewLike : addReviewLike)(review.reviewId)
      setLiked(updated.likedByCurrentUser)
      setLikes(updated.likeCount)
    } catch {
      setLiked(before.liked)
      setLikes(before.likes)
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="flex flex-col gap-2 border border-black bg-white px-3.5 pb-2 pt-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 font-sans">
          {review.authorId ? (
            <Link href={`/perfil/${review.authorId}?name=${encodeURIComponent(name)}`} className="block truncate text-base font-bold hover:text-[#c42e00]">{name}</Link>
          ) : (
            <p className="truncate text-base font-bold">{name}</p>
          )}
          {(followed || verified) && (
            <p className="text-[13px] text-black/65">{[followed && "Le sigues", verified && (followed ? "asistencia verificada" : "Asistencia verificada")].filter(Boolean).join(", ")}</p>
          )}
        </div>
        <p className="shrink-0 font-sans text-2xl font-black leading-none" aria-label={`Nota: ${review.overallRating} de 5`}>{review.overallRating}</p>
      </div>
      {review.comment && <p className="whitespace-pre-line font-sans text-base [overflow-wrap:anywhere]">{review.comment}</p>}
      <button
        type="button"
        onClick={vote}
        disabled={busy}
        aria-pressed={liked}
        className={`min-h-11 self-start font-mono text-xs font-bold uppercase tracking-wider ${liked ? "text-[#c42e00]" : "text-black hover:text-[#c42e00]"}`}
      >
        {liked ? "Votada ✓" : "Votar reseña"}{likes > 0 && ` · ${likes}`}
      </button>
    </li>
  )
}
