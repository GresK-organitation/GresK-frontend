"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { AuthModal } from "@/components/auth/auth-modal"
import { SkeletonBlock } from "@/components/ui/editorial"
import { useArtistDetail } from "@/hooks/use-artist-detail"
import { useNow } from "@/hooks/use-enriched-tickets"
import { useAuth } from "@/lib/auth-context"
import type { ArtistSummary, EventResponse } from "@/lib/api/types/event"
import { getEventReviews, getUserAttendedEvents } from "@/lib/api/review"
import type { AttendedEventResponse, ReviewResponse } from "@/lib/api/types/review"
import { getFollowing } from "@/lib/api/social"
import { agreement, CATEGORIES, comparison, decimal, longDate, sortReviews, summarize, type Summary } from "@/lib/events/sheet"
import { EventPhotos } from "./event-photos"
import { EventReviews } from "./event-reviews"
import { SHEET_BTN, SHEET_BTN_INVERSE, SHEET_LINK, SheetSection, SheetTopBar, useShare } from "./shared"

interface Data {
  reviews: ReviewResponse[]
  mine: AttendedEventResponse | null
  following: ReadonlySet<string>
}

/** Ficha de un concierto terminado: la nota, tu noche y lo que cuenta la gente. */
export function EventAfter({ event }: { event: EventResponse }) {
  const { isReady, isLoggedIn, role, accountId } = useAuth()
  const now = useNow()
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [authOpen, setAuthOpen] = useState(false)

  useEffect(() => {
    if (!isLoggedIn) return
    let cancelled = false
    Promise.all([
      getEventReviews(event.id),
      role === "user" ? getUserAttendedEvents().catch(() => []) : [],
      role === "user" && accountId ? getFollowing(accountId, 0, 100).catch(() => null) : null,
    ])
      .then(([reviews, attended, following]) => {
        if (cancelled) return
        setData({
          reviews,
          mine: attended.find((a) => a.eventId === event.id) ?? null,
          following: new Set(following && !following.forbidden ? following.users.map((u) => u.id) : []),
        })
      })
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [event.id, isLoggedIn, role, accountId, attempt])

  const summary = useMemo(() => (data ? summarize(data.reviews) : null), [data])
  const others = useMemo(
    () => (data ? sortReviews(data.reviews.filter((r) => r.reviewId !== data.mine?.reviewId), data.following) : []),
    [data],
  )
  const mine = data?.mine ?? null
  const headliner = event.artists[0]
  const artistNames = event.artists.map((a) => a.name).filter((n) => n.toLowerCase() !== event.title.toLowerCase()).join(", ")
  const place = [event.place, event.city].filter(Boolean).join(", ")

  return (
    <main className="pb-32 pt-16 text-black">
      <header className="bg-black text-white">
        <div className="mx-auto max-w-2xl px-4 pb-6">
          <SheetTopBar eventId={event.id} title={event.title} />
          <div className="flex flex-col gap-5 pt-2">
            <div className="flex flex-col gap-2.5 font-sans">
              {event.eventDate && <p className="text-sm text-white/75">Terminó el {longDate(event.eventDate, now).toLowerCase()}</p>}
              <h1 className="text-[40px]! font-black! uppercase leading-[1.04]! tracking-[-0.035em]! text-white! [overflow-wrap:anywhere] sm:text-6xl!">{event.title}</h1>
              {(artistNames || place) && <p className="text-base">{[artistNames, place].filter(Boolean).join(" · ")}</p>}
            </div>
            {summary ? (
              <Score summary={summary} partial={summary.count < (data?.reviews.length ?? 0)} />
            ) : data ? (
              <p className="font-sans text-lg font-bold">Aún sin nota: nadie lo ha valorado.</p>
            ) : isReady && !isLoggedIn ? (
              <div className="flex flex-col items-start gap-3 font-sans">
                <p>Entra para ver la nota y lo que cuenta la gente.</p>
                <button type="button" onClick={() => setAuthOpen(true)} className={`${SHEET_BTN} w-auto!`}>Iniciar sesión</button>
              </div>
            ) : failed ? (
              <div role="alert" className="flex flex-col items-start gap-3 font-sans">
                <p>No se pudieron cargar las reseñas.</p>
                <button type="button" onClick={() => { setFailed(false); setAttempt((n) => n + 1) }} className={`${SHEET_BTN} w-auto!`}>Reintentar</button>
              </div>
            ) : (
              <div className="h-28 animate-pulse bg-white/15" aria-label="Cargando la nota" />
            )}
          </div>
        </div>
      </header>

      {mine && (
        <div className="bg-[#FF3B00]">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3 font-sans">
            <p className="text-[17px] font-black uppercase">{mine.checkedIn === false ? "Tenías entrada" : "Tú estuviste"}</p>
            {mine.checkedIn && <p className="text-sm font-medium">Entrada escaneada ✓</p>}
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-2xl flex-col gap-10 px-4 pt-7">
        {isLoggedIn && !data && !failed && <SkeletonBlock className="h-64" />}
        {mine?.pending && <RatePrompt ticketId={mine.ticketId} />}
        {mine?.reviewId && <MyNight event={event} mine={mine} summary={summary} alone={others.length === 0} />}
        {data && role === "user" && <EventPhotos event={event} accountId={accountId} attended={!!mine} />}
        {others.length > 0 && <EventReviews reviews={others} following={data!.following} />}
        {headliner && <SeeAgain artist={headliner} isLoggedIn={isLoggedIn} eventId={event.id} now={now} />}
      </div>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} stay />
    </main>
  )
}

function Score({ summary, partial }: { summary: Summary; partial: boolean }) {
  const max = Math.max(...summary.spread.map((s) => s.count))
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-5">
      <div className="font-sans">
        <p className="text-[clamp(80px,26vw,104px)] font-black leading-[0.8] tracking-[-0.06em]">{decimal(summary.average)}</p>
        <p className="mt-4 text-sm text-white/75">
          de 5, con {summary.count} {summary.count === 1 ? "reseña" : "reseñas"}
          {partial && <><br />de asistencia verificada</>}
        </p>
      </div>
      <ul className="flex flex-col gap-1 font-mono text-[13px]">
        {summary.spread.map(({ note, count }) => (
          <li key={note} aria-label={`${count} con un ${note}`} className="grid grid-cols-[14px_minmax(0,1fr)_24px] items-center gap-2.5">
            <span>{note}</span>
            <span className="h-3 bg-white/20"><span className="block h-full bg-white" style={{ width: `${(count / max) * 100}%` }} /></span>
            <span className="text-right">{count}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function RatePrompt({ ticketId }: { ticketId: string }) {
  return (
    <SheetSection title="¿Qué tal estuvo?">
      <p className="font-sans text-base">Pon tu nota y la verás aquí, al lado de la del resto.</p>
      <Link href={`/my-events/${ticketId}/review`} className={`${SHEET_BTN_INVERSE} bg-[#FF3B00]! text-black! hover:bg-black! hover:text-white!`}>
        Valorar, +50 puntos
      </Link>
    </SheetSection>
  )
}

function MyNight({ event, mine, summary, alone }: {
  event: EventResponse
  mine: AttendedEventResponse
  summary: Summary | null
  /** Nadie más lo ha valorado. */
  alone: boolean
}) {
  // Compararte solo contigo no dice nada.
  const average = summary && summary.count > 1 ? summary : null
  const { share, notice } = useShare(event.id, event.title, `Le puse un ${mine.overallRating} de 5 a ${event.title} en GresK.`)

  return (
    <SheetSection title="Tu noche">
      <div className="flex items-center gap-4 font-sans">
        <p className="text-6xl font-black leading-[0.9] tracking-tight">{mine.overallRating}</p>
        <p className="text-base">
          {average ? (
            <><strong>{comparison(mine.overallRating, average.average)}</strong>{agreement(mine, average.categories) && <><br />{agreement(mine, average.categories)}</>}</>
          ) : (
            <strong>{alone ? "Eres la primera persona en valorarlo." : "Aún no hay más notas de asistencia verificada."}</strong>
          )}
        </p>
      </div>

      <div className="flex flex-col gap-3 border border-black bg-white px-3.5 py-4">
        {CATEGORIES.map(({ key, label }) => (
          <div key={key} className="grid grid-cols-[86px_minmax(0,1fr)_62px] items-center gap-2.5 font-sans text-[15px]">
            <span className="font-bold">{label}</span>
            <span className="relative block" aria-hidden>
              <span className="block h-2.5 border border-black bg-white"><span className="block h-full bg-black" style={{ width: `${mine[key] * 20}%` }} /></span>
              {average && <span className="absolute -top-1 h-[18px] w-1 bg-[#FF3B00]" style={{ left: `calc(${average.categories[key] * 20}% - 4px)` }} />}
            </span>
            <span className="text-right font-mono text-[13px]"><strong>{mine[key]}</strong>{average && ` / ${decimal(average.categories[key])}`}</span>
          </div>
        ))}
        {average && <p className="pt-1 font-sans text-[13px] text-black/65">En negro, tu nota. La marca naranja es la media de todos.</p>}
      </div>

      {mine.comment && <p className="font-sans text-[17px] [overflow-wrap:anywhere]">“{mine.comment}”</p>}

      <div className="grid grid-cols-2 gap-2.5">
        <Link href={`/my-events/${mine.ticketId}/review`} className={SHEET_BTN}>Editar</Link>
        <button type="button" onClick={share} className={SHEET_BTN_INVERSE}>{notice ?? "Compartir"}</button>
      </div>
    </SheetSection>
  )
}

/** Siguiente concierto del artista y su ficha. */
function SeeAgain({ artist, eventId, now, isLoggedIn }: { artist: ArtistSummary; eventId: string; now: number; isLoggedIn: boolean }) {
  const { detail } = useArtistDetail(artist.id, isLoggedIn)
  const next = detail?.nextEvent && detail.nextEvent.eventId !== eventId ? detail.nextEvent : null

  return (
    <SheetSection title={next ? "Vuelve a verlo" : "Sigue la pista"}>
      {next && (
        <Link href={`/events/${next.eventId}`} className="group flex items-center justify-between gap-3 border border-black bg-white p-3.5 font-sans hover:bg-black hover:text-white">
          <span className="min-w-0">
            <strong className="block text-[17px] font-black uppercase leading-tight [overflow-wrap:anywhere]">{next.title}</strong>
            <span className="mt-1 block text-sm">{[longDate(next.eventDate, now), next.venue, next.city].filter(Boolean).join(", ")}</span>
          </span>
          <span aria-hidden className="font-mono font-bold">-&gt;</span>
        </Link>
      )}
      <Link href={`/descubre/${artist.id}`} className={SHEET_LINK}>Ver la ficha de {artist.name} -&gt;</Link>
    </SheetSection>
  )
}
