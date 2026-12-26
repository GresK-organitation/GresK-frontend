"use client"

import Image from "next/image"
import Link from "next/link"
import { Suspense, useEffect, useState } from "react"
import { useParams, useSearchParams } from "next/navigation"
import { SHEET_BTN, SHEET_BTN_INVERSE, SHEET_LINK, useShare } from "@/components/fan/events/shared"
import { Perforation, TicketDetails, TicketPoster } from "@/components/fan/tickets/ticket-parts"
import { EditorialBackLink, EditorialShell, SkeletonBlock } from "@/components/ui/editorial"
import { useNow, whenLabel } from "@/hooks/use-enriched-tickets"
import { useLoad } from "@/hooks/use-load"
import { ApiError } from "@/lib/api/client"
import { getEvent } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { getTicketQrImage } from "@/lib/api/ticket"
import { hasEnded } from "@/lib/events/sheet"

export default function TicketPageWrapper() {
  return (
    <EditorialShell>
      <div className="mx-auto max-w-md">
        <EditorialBackLink href="/my-tickets/entradas" label="Mis entradas" className="mb-4" />
        <Suspense fallback={<SkeletonBlock className="h-[36rem]" />}>
          <TicketPage />
        </Suspense>
      </div>
    </EditorialShell>
  )
}

/** `invalid`: sin pagar, cancelada… con el motivo que da el servidor. */
type Qr = { url: string } | { failed: true; invalid: string | null }

function TicketPage() {
  const { id } = useParams<{ id: string }>()
  const searchParams = useSearchParams()
  const eventId = searchParams.get("eventId")
  const now = useNow()

  const [qr, setQr] = useState<Qr | null>(null)
  const [attempt, setAttempt] = useState(0)
  // El QR es lo que abre la puerta: se enseña aunque falle la ficha del concierto.
  const { data: event, loading } = useLoad(eventId, () => getEvent(eventId!))

  useEffect(() => {
    let cancelled = false
    let url: string | null = null
    getTicketQrImage(id)
      .then((u) => {
        url = u
        if (cancelled) URL.revokeObjectURL(u)
        else setQr({ url: u })
      })
      .catch((e) => {
        if (!cancelled) setQr({ failed: true, invalid: e instanceof ApiError && e.status === 409 ? e.message : null })
      })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [id, attempt])

  const shortId = id.substring(0, 8).toUpperCase()
  // Una entrada de un concierto cancelado conserva su QR, pero ya no abre la puerta.
  const invalid = event?.status === "CANCELLED" ? "El concierto se ha cancelado." : qr && "failed" in qr ? qr.invalid : null
  const qrUrl = qr && "url" in qr ? qr.url : null
  const ended = !!event && hasEnded(event, now)
  const label = !event || invalid ? null : ended ? "Ya terminó" : whenLabel(event.eventDate, now).label

  return (
    <>
      {searchParams.get("pago") === "simulado" && !invalid && (
        <p role="status" className="mb-4 border border-black bg-white px-3 py-2 font-sans text-sm font-bold text-black">
          Pago simulado (demo)
        </p>
      )}

      <article aria-label="Tu entrada" className="border-2 border-black bg-white">
        {/* El QR va justo bajo el cartel: en la puerta tiene que verse sin deslizar. */}
        {loading ? <SkeletonBlock className="h-36 border-0" /> : <TicketPoster event={event ?? null} label={label} heading="h1" className="min-h-36" />}

        <div className="flex flex-col items-center px-4 pb-5 pt-5">
          {invalid ? (
            <div role="alert" className="w-full bg-[#FF3B00] p-4 text-black">
              <p className="font-sans text-2xl font-black uppercase leading-none tracking-tight">Entrada no válida</p>
              <p className="mt-2 font-sans text-base">{invalid}</p>
            </div>
          ) : (
            <>
              <div className="flex aspect-square w-full max-w-64 items-center justify-center bg-white">
                {qrUrl ? (
                  <Image src={qrUrl} alt="Código QR de tu entrada" width={256} height={256} unoptimized className="h-full w-full object-contain" />
                ) : qr ? (
                  <div role="alert" className="flex w-full flex-col items-center gap-3 text-center">
                    <p className="font-sans text-base font-bold text-black">No se ha podido cargar el QR. Si no vuelve, enseña el número de la entrada en taquilla.</p>
                    <button type="button" onClick={() => { setQr(null); setAttempt((n) => n + 1) }} className={SHEET_BTN}>Reintentar</button>
                  </div>
                ) : (
                  <SkeletonBlock className="h-full border-0" />
                )}
              </div>
              {!ended && <p className="mt-4 text-center font-sans text-base font-bold text-black">Enséñalo en la puerta</p>}
            </>
          )}
          <p className="mt-1 font-mono text-xs font-bold uppercase tracking-widest text-black/60">Nº {shortId}</p>
        </div>

        {event && (
          <>
            <Perforation />
            <TicketDetails event={event} />
          </>
        )}

        <p className="bg-black px-4 py-2.5 text-center font-mono text-[10px] font-bold uppercase tracking-widest text-white">
          GresK <span className="text-[#FF3B00]">{"//"}</span> Entrada personal, no transferible
        </p>
      </article>

      <div className="mt-4 flex gap-2.5">
        {qrUrl && !invalid && (
          <a href={qrUrl} download={`entrada-${shortId}.png`} className={SHEET_BTN_INVERSE}>Guardar QR</a>
        )}
        {event && <ShareEvent event={event} />}
      </div>

      {eventId && <Link href={`/events/${eventId}`} className={`${SHEET_LINK} mt-4`}>Ver el concierto -&gt;</Link>}
    </>
  )
}

/** Comparte el concierto, nunca la entrada. */
function ShareEvent({ event }: { event: EventResponse }) {
  const { share, notice } = useShare(event.id, event.title)
  return <button type="button" onClick={share} className={SHEET_BTN}>{notice ?? "Compartir"}</button>
}
