"use client"

import { Suspense, useEffect, useState } from "react"
import { useParams, useSearchParams } from "next/navigation"
import { Navbar } from "@/components/navigation/navbar"
import { EventAfter } from "@/components/fan/events/event-after"
import { EventBefore } from "@/components/fan/events/event-before"
import { SHEET_BTN } from "@/components/fan/events/shared"
import { EditorialBackLink, EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import { useNow } from "@/hooks/use-enriched-tickets"
import { ApiError } from "@/lib/api/client"
import { getEvent } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { getUserTickets } from "@/lib/api/ticket"
import { isSold } from "@/lib/tickets/status"
import { useAuth } from "@/lib/auth-context"
import { hasEnded } from "@/lib/events/sheet"

/** Una sola dirección por concierto: antes de que termine se compra; después, se cuenta. */
export default function EventPage() {
  const { id } = useParams<{ id: string }>()
  return (
    <div className="min-h-screen bg-[#F4F1EA]">
      <Navbar />
      <Suspense fallback={<Loading />}>
        <EventSheet key={id} id={id} />
      </Suspense>
    </div>
  )
}

function EventSheet({ id }: { id: string }) {
  const recommendationId = useSearchParams().get("rec") ?? undefined
  const { isLoggedIn, role } = useAuth()
  const now = useNow()
  const [event, setEvent] = useState<EventResponse | null>(null)
  const [error, setError] = useState<"missing" | "failed" | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [ticketId, setTicketId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getEvent(id)
      .then((e) => !cancelled && setEvent(e))
      .catch((e) => {
        // 400 = la dirección no lleva un identificador válido.
        if (!cancelled) setError(e instanceof ApiError && [400, 404].includes(e.status) ? "missing" : "failed")
      })
    return () => {
      cancelled = true
    }
  }, [id, attempt])

  useEffect(() => {
    if (!isLoggedIn || role !== "user") return
    getUserTickets()
      .then((tickets) => setTicketId(tickets.find((t) => t.eventId === id && isSold(t))?.id ?? null))
      .catch(() => {})
  }, [id, isLoggedIn, role])

  if (error) {
    return (
      <main className="mx-auto max-w-2xl px-4 pb-32 pt-24">
        <EditorialBackLink href="/explora" label="Explora" />
        <EmptyBlock
          title={error === "missing" ? "Este concierto no existe" : "No se pudo cargar"}
          description={error === "missing" ? "Puede que se haya retirado." : "Revisa tu conexión e inténtalo de nuevo."}
        />
        {error === "failed" && (
          <button type="button" onClick={() => { setError(null); setAttempt((n) => n + 1) }} className={`${SHEET_BTN} mt-4`}>Reintentar</button>
        )}
      </main>
    )
  }
  if (!event) return <Loading />
  return hasEnded(event, now) ? (
    <EventAfter event={event} />
  ) : (
    <EventBefore event={event} ticketId={ticketId} recommendationId={recommendationId} />
  )
}

function Loading() {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-32 pt-24" aria-label="Cargando el concierto">
      <SkeletonBlock className="h-80" />
    </main>
  )
}
