"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AuthModal } from "@/components/auth/auth-modal"
import { Poster } from "@/components/fan/explora/feed-card"
import { useNow } from "@/hooks/use-enriched-tickets"
import { useAuth } from "@/lib/auth-context"
import { ApiError } from "@/lib/api/client"
import { formatGenres, purchaseTicket, purchasedTicketHref } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { redeemEarlyAccess } from "@/lib/api/passport"
import { countdown, localTime, longDate, saleState } from "@/lib/events/sheet"
import { untilLabel } from "@/lib/utils/night"
import { Lineup, LiveProof } from "./lineup"
import { SetlistRequests } from "./setlist-requests"
import { SHEET_BTN, SHEET_BTN_INVERSE, SheetSection, SheetTopBar } from "./shared"

const price = (amount: number) =>
  amount === 0 ? "Gratis" : `${Number.isInteger(amount) ? amount : amount.toFixed(2).replace(".", ",")} €`

/** Ficha de un concierto que aún no ha terminado: decidir y comprar. */
export function EventBefore({ event, ticketId, recommendationId }: {
  event: EventResponse
  /** Tu entrada para este concierto, si ya la tienes. */
  ticketId: string | null
  /** Recomendación de un creador por la que se llegó: se atribuye en la compra. */
  recommendationId?: string
}) {
  const router = useRouter()
  const { isLoggedIn, role } = useAuth()
  const now = useNow()
  const [authOpen, setAuthOpen] = useState(false)
  const [buying, setBuying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [compact, setCompact] = useState(false)
  const buyRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const state = saleState(event, !!ticketId, now)
  const left = countdown(event.eventDate, now)
  const headliner = event.artists[0]
  const place = event.place ?? event.city
  const address = [event.street, event.city].filter(Boolean).join(", ")
  const currentPrice = event.discountedAmount ?? event.amount
  const discounted = event.discountedAmount != null && event.discountedAmount < event.amount

  // Cuando el botón de comprar se va por arriba, pasa a una barra bajo la navegación.
  useEffect(() => {
    const el = buttonRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => setCompact(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { rootMargin: "-64px 0px 0px 0px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [state])

  async function buy() {
    if (!isLoggedIn) {
      setAuthOpen(true)
      return
    }
    if (role !== "user") {
      setError("Solo las cuentas de fan pueden comprar entradas.")
      buyRef.current?.scrollIntoView({ block: "center" })
      return
    }
    setBuying(true)
    setError(null)
    try {
      const ticket = await purchaseTicket(event.id, recommendationId)
      router.push(purchasedTicketHref(ticket))
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo completar la compra.")
      buyRef.current?.scrollIntoView({ block: "center" })
      setBuying(false)
    }
  }

  const buyButton = (
    <button ref={buttonRef} type="button" onClick={buy} disabled={buying} className={`${SHEET_BTN_INVERSE} min-h-14 text-[15px]!`}>
      {buying ? "Procesando…" : "[ Comprar entrada ]"}
    </button>
  )

  return (
    <>
      {compact && state === "onSale" && (
        <div className="fixed inset-x-0 top-16 z-40 bg-black text-white">
          <div className="mx-auto flex max-w-5xl items-center gap-3 py-2 pl-4 pr-2">
            <p className="min-w-0 flex-1 truncate font-sans text-[15px] font-black uppercase">{event.title}</p>
            <p className="shrink-0 font-sans font-bold">{price(currentPrice)}</p>
            <button type="button" onClick={buy} disabled={buying} className="min-h-11 shrink-0 bg-white px-4 font-mono text-[13px] font-bold uppercase tracking-wider text-black hover:bg-[#FF3B00] disabled:opacity-60">
              {buying ? "…" : "Comprar"}
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-5xl pb-32 pt-16 text-black lg:px-8">
        <div className="px-4 lg:px-0">
          <SheetTopBar eventId={event.id} title={event.title} />
        </div>

        <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-10">
          <div className="relative h-64 overflow-hidden border-y border-black bg-black lg:sticky lg:top-24 lg:aspect-[4/5] lg:h-auto lg:border">
            <Poster image={event.coverImageUrl} name={event.title} width={1000} eager />
            {left && state !== "cancelled" && (
              <span className="absolute bottom-0 left-0 bg-[#FF3B00] px-3 py-1.5 font-mono text-xs font-bold uppercase">{left}</span>
            )}
          </div>

          <div className="flex flex-col gap-10 px-4 pt-5 lg:px-0 lg:pt-0">
            <div className="flex flex-col gap-3.5">
              <h1 className="font-sans text-[38px]! font-black! uppercase leading-[1.04]! tracking-[-0.035em]! [overflow-wrap:anywhere] sm:text-5xl!">
                {event.title}
              </h1>
              <div className="font-sans">
                {event.eventDate && <p className="text-lg font-bold">{longDate(event.eventDate, now)}, {localTime(event.eventDate)}</p>}
                {place && <p className="mt-0.5 text-base">{[place, event.place ? event.city : null].filter(Boolean).join(", ")}</p>}
              </div>

              <div ref={buyRef} className="flex flex-col gap-3.5 border-2 border-black bg-white p-4">
                {state === "onSale" && (
                  <>
                    <div className="flex items-end justify-between gap-3">
                      <p className="font-sans text-[40px] font-black leading-none tracking-tight">
                        {price(currentPrice)}
                        {discounted && <s className="ml-2 text-lg font-medium tracking-normal text-black/65">{price(event.amount)}</s>}
                      </p>
                      <Availability event={event} now={now} discounted={discounted} />
                    </div>
                    <SoldBar event={event} />
                    {buyButton}
                    <p className="font-sans text-[13px] text-black/65">Te llega a Mi Noche al momento, con su QR.</p>
                  </>
                )}
                {state === "hasTicket" && (
                  <>
                    <Status title="Vas a ir" note={null} />
                    <Link href={`/my-tickets/${ticketId}?eventId=${event.id}`} className={SHEET_BTN_INVERSE}>[ Ver mi entrada ]</Link>
                  </>
                )}
                {state === "soldOut" && (
                  <Closed title="Agotado" note={event.totalCapacity ? `${event.totalCapacity.toLocaleString("es-ES")} entradas vendidas` : null} />
                )}
                {state === "cancelled" && (
                  <>
                    <Status title="Cancelado" note="No se puede comprar" />
                    {ticketId && <Link href={`/my-tickets/${ticketId}?eventId=${event.id}`} className={SHEET_BTN_INVERSE}>Ver mi entrada</Link>}
                    <Link href="/explora" className={SHEET_BTN}>Ver otros conciertos</Link>
                  </>
                )}
                {state === "started" && <Closed title="Ya ha empezado" note="Venta cerrada" />}
                {state === "notYet" && <Closed title="Aún no a la venta" note={null} />}
                {error && <p role="alert" className="font-sans text-sm font-bold text-[#c42e00]">{error}</p>}
              </div>

              {state === "onSale" && isLoggedIn && role === "user" && <EarlyAccess eventId={event.id} />}
            </div>

            {(event.description || event.genres.length > 0) && (
              <SheetSection title="De qué va">
                {event.description && <p className="whitespace-pre-line font-sans text-base">{event.description}</p>}
                {event.genres.length > 0 && <p className="font-sans text-sm text-black/65">{formatGenres(event.genres, event.genres.length)}</p>}
              </SheetSection>
            )}

            {event.artists.length > 0 && <Lineup artists={event.artists} isLoggedIn={isLoggedIn} />}
            {headliner && <LiveProof artist={headliner} isLoggedIn={isLoggedIn} />}

            {place && (
              <SheetSection title="Cómo llegar">
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 font-sans text-base"><strong>{place}</strong>{address && <><br />{address}</>}</p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      event.street ? [event.place, address].filter(Boolean).join(", ")
                        : event.latitude != null && event.longitude != null ? `${event.latitude},${event.longitude}`
                        : [event.place, event.city].filter(Boolean).join(", "),
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${SHEET_BTN} w-auto! shrink-0 text-xs!`}
                  >
                    Abrir mapa
                  </a>
                </div>
              </SheetSection>
            )}

            {state !== "cancelled" && (
              <SetlistRequests
                eventId={event.id}
                headliner={headliner?.name ?? ""}
                canPropose={isLoggedIn}
                isPromoter={role === "promoter"}
                onNeedLogin={() => setAuthOpen(true)}
              />
            )}

            <p className="border-t border-black pt-3.5 font-sans text-[13px] text-black/65">
              Para mayores de 18 años (necesario traer DNI). El acceso podrá denegarse si no se cumplen las condiciones de entrada. Venta oficial de GresK.
            </p>
          </div>
        </div>
      </main>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} stay />
    </>
  )
}

function Availability({ event, now, discounted }: { event: EventResponse; now: number; discounted: boolean }) {
  const ends = event.flashDealEndsAt ? new Date(event.flashDealEndsAt).getTime() : null
  if (discounted && ends && ends > now) {
    return <p className="bg-[#FF3B00] px-2 py-1 text-right font-sans text-sm font-bold">Acaba en {untilLabel(ends, now)}</p>
  }
  if (event.availableCapacity == null) return null
  return (
    <p className="text-right font-sans text-sm leading-snug">
      <strong>Quedan {event.availableCapacity.toLocaleString("es-ES")}</strong>
      {event.totalCapacity ? <><br />de {event.totalCapacity.toLocaleString("es-ES")} entradas</> : null}
    </p>
  )
}

function SoldBar({ event }: { event: EventResponse }) {
  if (!event.totalCapacity || event.availableCapacity == null) return null
  const sold = Math.round((1 - event.availableCapacity / event.totalCapacity) * 100)
  return (
    <div role="img" aria-label={`${sold}% vendido`} className="h-2.5 border border-black bg-white">
      <div className="h-full bg-black" style={{ width: `${sold}%` }} />
    </div>
  )
}

function Status({ title, note }: { title: string; note: string | null }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <p className="font-sans text-[26px] font-black leading-none tracking-tight">{title}</p>
      {note && <p className="text-right font-sans text-sm">{note}</p>}
    </div>
  )
}

function Closed({ title, note }: { title: string; note: string | null }) {
  return (
    <>
      <Status title={title} note={note} />
      <Link href="/explora" className={SHEET_BTN}>Ver otros conciertos</Link>
    </>
  )
}

/** Acceso anticipado del pasaporte. El evento no dice si lo ofrece: si no existe, el canje responde 404 y se avisa. */
function EarlyAccess({ eventId }: { eventId: string }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function redeem() {
    setBusy(true)
    try {
      await redeemEarlyAccess(eventId)
      setMessage("Acceso anticipado canjeado.")
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0
      setMessage(
        status === 404 ? "Este concierto no tiene acceso anticipado."
          : status === 409 ? "Ya lo habías canjeado."
          : status === 422 ? "El cupo de acceso anticipado se ha agotado."
          : status === 403 ? (e as ApiError).message
          : "No se pudo canjear el acceso anticipado.",
      )
    } finally {
      setBusy(false)
    }
  }

  if (message) return <p role="status" className="font-sans text-sm">{message}</p>
  return (
    <button type="button" onClick={redeem} disabled={busy} className="min-h-11 self-start text-left font-sans text-sm underline underline-offset-4 hover:text-[#c42e00] disabled:opacity-60">
      {busy ? "Canjeando…" : "Canjear acceso anticipado con mi pasaporte"}
    </button>
  )
}
