"use client"

import { useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  Star,
  Mic2,
  Volume2,
  Users,
  Building2,
  ListMusic,
  Check,
} from "lucide-react"
import {
  EditorialBackLink,
  EditorialShell,
  EmptyBlock,
  SectionHeading,
  SkeletonBlock,
} from "@/components/ui/editorial"
import { getUserAttendedEvents, submitReview, updateReview } from "@/lib/api/review"
import type { AttendedEventResponse } from "@/lib/api/types/review"
import { createJournalEntry, uploadJournalMedia } from "@/lib/api/journal"
import { ConcertPhotos } from "@/components/fan/journal/concert-photos"

type RatingsKey = "artista" | "sonido" | "ambiente" | "sala" | "repertorio"

const CATEGORIES: { key: RatingsKey; label: string; icon: React.ElementType }[] = [
  { key: "artista",   label: "Artista",    icon: Mic2 },
  { key: "sonido",    label: "Sonido",     icon: Volume2 },
  { key: "ambiente",  label: "Ambiente",   icon: Users },
  { key: "sala",      label: "Sala",       icon: Building2 },
  { key: "repertorio",label: "Repertorio", icon: ListMusic },
]

const BASE_POINTS   = 50
const BONUS_COMPLETE = 25

const ES_MONTHS_SHORT = [
  "ENE","FEB","MAR","ABR","MAY","JUN","JUL","AGO","SEP","OCT","NOV","DIC",
]

function fmtDate(iso: string | null): string {
  if (!iso) return "—"
  const d = new Date(iso + "T00:00:00")
  return `${String(d.getDate()).padStart(2,"0")} ${ES_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`
}

export default function ReviewPage() {
  const params = useParams<{ id: string }>()
  const router  = useRouter()
  const ticketId = params.id

  const [event, setEvent]     = useState<AttendedEventResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const [ratings, setRatings] = useState<Record<RatingsKey, number>>({
    artista: 0, sonido: 0, ambiente: 0, sala: 0, repertorio: 0,
  })
  const [comment,   setComment]   = useState("")
  const [submitted, setSubmitted] = useState(false)
  const [photos,    setPhotos]    = useState<File[]>([])
  const [shared,    setShared]    = useState(false)
  const [photosFailed, setPhotosFailed] = useState(false)
  // La entrada del diario se crea una sola vez, aunque haya que reintentar la subida.
  const entryId = useRef<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    getUserAttendedEvents()
      .then((list) => {
        const found = list.find((e) => e.ticketId === ticketId)
        if (!found) {
          setNotFound(true)
          return
        }
        setEvent(found)
        // Ya valorado: la misma pantalla sirve para cambiar la nota y el comentario.
        if (!found.pending) {
          setRatings({
            artista: found.artistRating, sonido: found.soundRating, ambiente: found.ambienceRating,
            sala: found.venueRating, repertorio: found.setlistRating,
          })
          setComment(found.comment ?? "")
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false))
  }, [ticketId])

  if (loading) {
    return (
      <EditorialShell>
        <EditorialBackLink href="/my-events" label="Mis eventos" />
        <SkeletonBlock className="h-64" />
      </EditorialShell>
    )
  }

  if (notFound || !event) {
    return (
      <EditorialShell>
        <EditorialBackLink href="/my-events" label="Mis eventos" />
        <EmptyBlock title="Evento no encontrado" description="No encontramos una entrada tuya para este concierto." />
      </EditorialShell>
    )
  }

  if (!event.pending && !event.reviewId) {
    return (
      <EditorialShell>
        <EditorialBackLink href="/my-events" label="Mis eventos" />
        <EmptyBlock title="Solo valora quien entró" description="Tu entrada para este concierto no se escaneó en la puerta." />
      </EditorialShell>
    )
  }

  const reviewId    = event.pending ? null : event.reviewId
  const sheetUrl    = `/events/${event.eventId}`
  const allRated    = Object.values(ratings).every((r) => r > 0)
  const hasComment  = comment.trim().length > 0
  const completeBonus = allRated && hasComment ? BONUS_COMPLETE : 0
  const totalPoints = BASE_POINTS + completeBonus

  async function handleSubmit() {
    if (!allRated || submitting) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      const review = {
        artistRating:   ratings.artista,
        soundRating:    ratings.sonido,
        ambienceRating: ratings.ambiente,
        venueRating:    ratings.sala,
        setlistRating:  ratings.repertorio,
        comment: comment.trim() || undefined,
      }
      if (reviewId) {
        await updateReview(reviewId, { ...review, photoUrl: event!.photoUrl ?? undefined })
        router.replace(sheetUrl)
        return
      }
      await submitReview({ ticketId: event!.ticketId, eventId: event!.eventId, ...review })
      setSubmitted(true)
      await uploadPhotos()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al enviar la valoración"
      setSubmitError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  /** Las fotos se guardan como entrada del diario unida al concierto. */
  async function uploadPhotos() {
    setPhotosFailed(false)
    let pending = photos
    try {
      if (pending.length > 0) {
        entryId.current ??= (
          await createJournalEntry({
            eventId: event!.eventId,
            artistName: event!.title.slice(0, 150),
            date: event!.date ?? new Date().toISOString().slice(0, 10),
            datePrecision: "EXACT_DATE",
            venueName: event!.venue,
            visibility: shared ? "PUBLIC" : "PRIVATE",
          })
        ).entryId
        for (const file of photos) {
          await uploadJournalMedia(entryId.current, "PHOTO", file)
          pending = pending.slice(1)
        }
      }
      setTimeout(() => router.replace(sheetUrl), 1800)
    } catch {
      // Solo quedan por subir las que faltan.
      setPhotos(pending)
      setPhotosFailed(true)
    }
  }

  async function retryPhotos() {
    setSubmitting(true)
    await uploadPhotos()
    setSubmitting(false)
  }

  return (
    <EditorialShell>
      <div className="mx-auto max-w-2xl">
        <EditorialBackLink href="/my-events" label="Mis eventos" />

        {/* Cabecera */}
        <section className="mb-8 border-b-2 border-black pb-6">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-black/60">{"//"} Valoración</p>
          <h1 className="mt-1 font-sans text-4xl font-black uppercase leading-[0.9] tracking-tighter text-black sm:text-6xl">
            ¿Cómo fue
            <br />
            la noche<span className="text-[#FF3B00]">?</span>
          </h1>
          <p className="mt-4 font-mono text-xs font-bold uppercase tracking-widest text-black/60">
            <span className="text-black">{event.title}</span>
            {event.venue && <> · {event.venue}</>}
            {event.date && <> · {fmtDate(event.date)}</>}
          </p>
        </section>

        {/* Valoraciones */}
        <section className="mb-8">
          <SectionHeading compact index="01" title="Tu nota" />
          <div className="grid gap-px border border-black bg-black">
            {CATEGORIES.map(({ key, label, icon: Icon }) => (
              <div key={key} className="flex items-center justify-between gap-4 bg-white p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center bg-black">
                    <Icon className="h-4 w-4 text-white" />
                  </div>
                  <span className="font-sans text-sm font-black uppercase tracking-tight text-black">{label}</span>
                </div>
                <InteractiveStars
                  value={ratings[key]}
                  onChange={(v) => setRatings({ ...ratings, [key]: v })}
                />
              </div>
            ))}
          </div>
        </section>

        {/* Comentario */}
        <section className="mb-8">
          <SectionHeading compact index="02" title="Cuéntanos más" note="Opcional" />
          <div className="border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value.slice(0, 300))}
              placeholder="¿Qué fue lo mejor de la noche?"
              rows={4}
              aria-label="Comentario"
              className="w-full resize-none bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/60"
            />
            <div className="mt-2 flex items-center justify-between border-t border-black pt-2">
              {reviewId ? (
                <span />
              ) : hasComment && allRated ? (
                <span className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#c42e00]">
                  <Check className="h-3 w-3" />
                  +{BONUS_COMPLETE} pts bonus
                </span>
              ) : (
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
                  Feedback completo +{BONUS_COMPLETE} pts
                </span>
              )}
              <span className="font-mono text-[10px] font-bold text-black/60">{comment.length}/300</span>
            </div>
          </div>
        </section>

        {/* Fotos: al editar se añaden desde la ficha del concierto */}
        {!reviewId && <section className="mb-8">
          <SectionHeading compact index="03" title="Tus fotos" note="Opcional" />
          <ConcertPhotos
            files={photos}
            onChange={setPhotos}
            shared={shared}
            onSharedChange={setShared}
            lockShared={photosFailed}
            disabled={submitting || (submitted && !photosFailed)}
          />
        </section>}

        {/* Recompensa */}
        {!reviewId && <section className="mb-8 border-2 border-black bg-black p-5 text-white">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/60">{"//"} Recompensa</p>
          <p className="mt-1 font-sans text-3xl font-black uppercase leading-none tracking-tighter">
            +{totalPoints} <span className="text-[#FF3B00]">pts</span>
          </p>
          {completeBonus > 0 && (
            <p className="mt-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white/70">
              Feedback completo: <span className="text-white">+{completeBonus} pts extra</span>
            </p>
          )}
        </section>}

        {submitError && (
          <p role="alert" className="mb-4 border-2 border-[#FF3B00] bg-white p-3 text-center font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">
            {submitError}
          </p>
        )}

        {photosFailed && (
          <div role="alert" className="mb-4 border-2 border-[#FF3B00] bg-white p-4">
            <p className="font-sans text-sm text-black">
              Tu valoración está enviada, pero {photos.length === 1 ? "queda 1 foto" : `quedan ${photos.length} fotos`} sin subir.
            </p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={retryPhotos} disabled={submitting} className="min-h-11 flex-1 bg-black font-sans text-sm font-bold text-white disabled:opacity-60">
                {submitting ? "Subiendo…" : "Reintentar"}
              </button>
              <button type="button" onClick={() => router.replace(sheetUrl)} className="min-h-11 flex-1 border border-black font-sans text-sm font-bold text-black">
                Seguir sin ellas
              </button>
            </div>
          </div>
        )}

        {/* Enviar */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!allRated || submitted || submitting}
          className={`flex w-full items-center justify-center gap-2 border-2 border-black px-6 py-4 font-mono text-sm font-bold uppercase tracking-widest transition-colors ${
            allRated || submitted
              ? "bg-[#FF3B00] text-black hover:bg-black hover:text-white disabled:opacity-70"
              : "cursor-not-allowed bg-white text-black/60"
          }`}
        >
          {submitted && !submitting ? (
            <>
              <Check className="h-4 w-4" />
              [ Valoración enviada ]
            </>
          ) : reviewId ? (
            submitting ? "Guardando…" : "[ Guardar cambios ]"
          ) : submitting ? (
            photos.length > 0 ? "Enviando y subiendo fotos…" : "Enviando…"
          ) : (
            "[ Enviar y ganar puntos -> ]"
          )}
        </button>
        {!allRated && (
          <p className="mt-3 text-center font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
            Puntúa las 5 categorías para enviar
          </p>
        )}
      </div>
    </EditorialShell>
  )
}

// ── Interactive Stars ─────────────────────────────────────────────────────────

function InteractiveStars({ value, onChange }: {
  value: number; onChange: (v: number) => void
}) {
  const [hover, setHover] = useState(0)
  const display = hover || value

  return (
    <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          onClick={() => onChange(i)}
          onMouseEnter={() => setHover(i)}
          className="transition-transform hover:scale-110"
          aria-label={`${i} estrellas`}
        >
          <Star
            className={`h-5 w-5 transition-colors ${
              i <= display ? "fill-black text-black" : "fill-black/10 text-black/10"
            }`}
          />
        </button>
      ))}
    </div>
  )
}
