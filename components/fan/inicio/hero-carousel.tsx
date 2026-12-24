"use client"

import Link from "next/link"
import { useRef, useState } from "react"
import { EditorialPhoto } from "@/components/ui/editorial-photo"
import { photoUrl } from "@/lib/utils/image"
import { average, namesLabel, rating, shortDate, type EventInfo, type Photo, type ReviewGroup } from "./model"

const CARD = "flex w-full shrink-0 snap-center flex-col border-2 border-black bg-black text-white"

/** Recuadros que se deslizan entre sí: la noche de tu gente (si la hay) y encontrar gente. */
export function HeroCarousel({ night, info, photo }: {
  night: ReviewGroup | null
  info: EventInfo | undefined
  /** Foto de alguien de tu gente en ese concierto; si no hay, el cartel del evento. */
  photo?: Photo
}) {
  const track = useRef<HTMLDivElement>(null)
  const [slide, setSlide] = useState(0)
  const labels = night ? ["La noche de tu gente", "Encuentra a tu gente"] : ["Encuentra a tu gente"]

  const quoted = night?.reviews.find((r) => r.review.comment?.trim())
  const cover = photoUrl(photo?.url ?? night?.cover, { w: 900, ar: "16:9" })
  const where = [info?.place, shortDate(info?.date ?? null)].filter(Boolean).join(" · ")

  return (
    <section aria-label="Destacado">
      <div
        ref={track}
        onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
      >
        {night && quoted && (
          <article className={CARD}>
            <div className="relative h-44 overflow-hidden bg-[#2b2b2b]">
              <EditorialPhoto src={cover} eager />
              {photo && (
                <span className="absolute bottom-3 left-3 bg-black/75 px-2 py-1 font-mono text-[11px] uppercase text-white">
                  Foto de {photo.authorName.split(" ")[0]}
                </span>
              )}
              <span className="absolute left-3 top-3 bg-[#FF3B00] px-2 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black">
                La noche de tu gente
              </span>
              <span className="absolute bottom-3 right-3 bg-white px-2.5 py-1.5 font-mono text-lg font-bold text-black">
                {rating(average(night.reviews))}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-2.5 p-4">
              <div>
                <h2 className="line-clamp-2 font-sans text-3xl! font-black uppercase leading-none text-white!">{night.title}</h2>
                {where && <p className="mt-1.5 font-mono text-xs uppercase text-white/75">{where}</p>}
              </div>
              <p className="line-clamp-2 font-sans text-[15px] font-bold leading-snug">“{quoted.review.comment}”</p>
              <p className="font-sans text-[13px] text-white/80">
                {namesLabel(night.reviews)} {new Set(night.reviews.map((r) => r.authorId)).size > 1 ? "lo han reseñado" : "lo ha reseñado"}
              </p>
              <Link href={`/events/${night.eventId}`} className="mt-auto flex min-h-11 items-center justify-center bg-white font-sans text-sm font-black text-black!">
                Ver evento
              </Link>
            </div>
          </article>
        )}

        <article className={`${CARD} min-h-64 gap-3.5 p-4 pt-5`}>
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00]">Tu círculo</p>
          <h2 className="font-sans text-3xl! font-black uppercase leading-none text-white!">Encuentra a tu gente</h2>
          <p className="font-sans text-[15px] leading-relaxed text-white/85">
            Busca a tus amigos y síguelos. Sus reseñas y sus fotos aparecerán aquí.
          </p>
          <Link href="/buscar" className="mt-auto flex min-h-12 items-center justify-center bg-[#FF3B00] font-sans text-[15px] font-black text-black!">
            Buscar personas
          </Link>
        </article>
      </div>

      {labels.length > 1 && (
        <div className="flex justify-center">
          {labels.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              aria-current={i === slide}
              onClick={() => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" })}
              className="flex h-8 w-11 items-center justify-center"
            >
              <span className={`block h-1 ${i === slide ? "w-7 bg-black" : "w-3.5 bg-black/35"}`} />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
