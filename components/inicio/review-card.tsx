"use client"

import Link from "next/link"
import { useState } from "react"
import { EditorialPhoto } from "@/components/ui/editorial-photo"
import { addReviewLike, removeReviewLike } from "@/lib/api/review"
import type { ReviewResponse } from "@/lib/api/types/review"
import { photoUrl } from "@/lib/utils/image"
import { ago, average, namesLabel, rating, type FriendReview, type Photo, type ReviewGroup } from "./model"
import { PhotoViewer, Thumbnails } from "./photos"

const CATEGORIES = [
  ["Artista", "artistRating"],
  ["Sonido", "soundRating"],
  ["Ambiente", "ambienceRating"],
  ["Sala", "venueRating"],
  ["Repertorio", "setlistRating"],
] as const

const COVER = "relative flex w-full items-end overflow-hidden bg-[#2b2b2b] p-4"

const profileHref = (r: FriendReview) => `/perfil/${r.authorId}?name=${encodeURIComponent(r.authorName)}`

/** Una reseña grande como cita; si hay más del mismo concierto, se despliegan debajo. */
export function ReviewCard({ group, photos, onVote, onReported }: {
  group: ReviewGroup
  /** Fotos de tu gente en este concierto: la primera sustituye al cartel. */
  photos: Photo[]
  onReported: (entryId: string) => void
  onVote: (updated: ReviewResponse) => void
}) {
  const [notes, setNotes] = useState(false)
  const [others, setOthers] = useState(false)
  const [voting, setVoting] = useState(false)
  const [viewing, setViewing] = useState<number | null>(null)
  const [voteError, setVoteError] = useState(false)

  const main = group.reviews.find((r) => r.review.comment?.trim()) ?? group.reviews[0]
  const rest = group.reviews.filter((r) => r !== main)
  const { review } = main
  const photo = photos[0]
  const cover = photoUrl(photo?.url ?? group.cover, { w: 900, ar: photo ? "4:5" : "4:3" })

  async function vote() {
    setVoting(true)
    setVoteError(false)
    try {
      onVote(await (review.likedByCurrentUser ? removeReviewLike : addReviewLike)(review.reviewId))
    } catch {
      setVoteError(true)
    } finally {
      setVoting(false)
    }
  }

  const hero = (
    <>
      <EditorialPhoto src={cover} />
      <span className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/10" aria-hidden />
      <span className="relative font-sans text-[28px] font-black leading-[1.08] tracking-tight text-white">
        {review.comment?.trim() ? <span className="line-clamp-4">“{review.comment}”</span> : group.title}
      </span>
    </>
  )

  return (
    <article className="-mx-4 bg-black text-white md:mx-0">
      {photo ? (
        <button type="button" onClick={() => setViewing(0)} aria-label={`Ver foto de ${photo.authorName}`} className={`${COVER} aspect-[4/5] text-left`}>
          {hero}
          <span className="absolute left-3 top-3 bg-black/75 px-2 py-1 font-mono text-[11px] uppercase text-white">
            Foto de {photo.authorName.split(" ")[0]}
          </span>
        </button>
      ) : (
        <Link href={`/events/${group.eventId}`} className={`${COVER} min-h-64`}>
          {hero}
        </Link>
      )}

      <div className="flex flex-col gap-3.5 px-4 pb-5 pt-3">
        <Thumbnails photos={photos} from={1} onOpen={setViewing} />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-sans text-[15px]">
              {group.community && <span className="text-white/65">De la comunidad · </span>}
              <Link href={profileHref(main)} className="font-bold underline underline-offset-2">{main.authorName}</Link>
              {rest.length > 0 && <strong>{namesLabel(group.reviews).slice(main.authorName.length)}</strong>}{" "}
              {rest.length > 0 ? "reseñaron" : "reseñó"}
            </p>
            <Link href={`/events/${group.eventId}`} className="mt-1 block font-sans text-[15px] font-black uppercase">
              {group.title}
            </Link>
            <p className="mt-1 font-mono text-[11px] uppercase text-white/65">
              {ago(review.createdAt)}
              {review.attendanceVerification === "TICKET_VERIFIED" && " · Asistencia verificada"}
            </p>
          </div>
          <span className="shrink-0 border border-white px-2 py-1.5 font-mono text-base font-bold">
            {rating(average(group.reviews))}
          </span>
        </div>

        {notes && (
          <dl className="grid grid-cols-2 gap-x-5 gap-y-2 border-t border-white/25 pt-3 font-mono text-xs uppercase">
            {CATEGORIES.map(([label, key]) => (
              <div key={key} className="flex justify-between gap-2">
                <dt>{label}</dt>
                <dd>{rating(review[key])}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={vote}
            disabled={voting}
            aria-pressed={review.likedByCurrentUser}
            className={`min-h-11 flex-1 border border-white font-sans text-[13px] font-bold disabled:opacity-60 ${
              review.likedByCurrentUser ? "bg-white text-black" : ""
            }`}
          >
            {review.likedByCurrentUser ? "Votada ✓" : "Votar reseña"}
            {review.likeCount > 0 && ` · ${review.likeCount}`}
          </button>
          <button type="button" onClick={() => setNotes((v) => !v)} aria-expanded={notes} className="min-h-11 border border-white px-3.5 font-sans text-[13px] font-bold">
            {notes ? "Ocultar notas" : "Ver notas"}
          </button>
        </div>
        {voteError && <p role="alert" className="font-sans text-[13px] text-white/80">No se pudo guardar el voto.</p>}

        {rest.length > 0 && (
          <>
            <button type="button" onClick={() => setOthers((v) => !v)} aria-expanded={others} className="min-h-11 text-left font-sans text-[13px] underline underline-offset-2">
              {others ? "Ocultar" : rest.length === 1 ? "Ver la otra reseña" : `Ver las otras ${rest.length} reseñas`}
            </button>
            {others && (
              <ul className="flex flex-col gap-3">
                {rest.map((r) => (
                  <li key={r.review.reviewId} className="border-t border-white/25 pt-3">
                    <p className="flex justify-between gap-3 font-sans text-sm">
                      <Link href={profileHref(r)} className="font-bold underline underline-offset-2">{r.authorName}</Link>
                      <span className="font-mono">{rating(r.review.overallRating)}</span>
                    </p>
                    {r.review.comment?.trim() && <p className="mt-1.5 font-sans text-sm leading-relaxed text-white/85">“{r.review.comment}”</p>}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      <PhotoViewer photos={photos} start={viewing} onClose={() => setViewing(null)} onReported={onReported} />
    </article>
  )
}
