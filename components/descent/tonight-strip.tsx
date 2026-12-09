"use client"

import Link from "next/link"
import { splitTickets, useEnrichedTickets, useNow, whenLabel } from "@/hooks/use-enriched-tickets"
import { useAuth } from "@/lib/auth-context"

const AHEAD_MS = 48 * 60 * 60 * 1000
const AFTER_MS = 7 * 24 * 60 * 60 * 1000

/**
 * Explora reacciona a tu noche: con entrada en las próximas 48 h, calienta con el cartel;
 * tras un evento reciente, baja desde sus géneros. Sin entradas no se pinta nada.
 */
export function TonightStrip() {
  const { isLoggedIn } = useAuth()
  const { tickets } = useEnrichedTickets(isLoggedIn)
  const now = useNow()
  if (!isLoggedIn || tickets.length === 0) return null

  const { upcoming, past } = splitTickets(tickets, now)
  const soon = upcoming.find(
    ({ event }) => event?.eventDate && new Date(event.eventDate).getTime() - now <= AHEAD_MS && (event.artists?.length ?? 0) > 0,
  )
  const recent = past.find(
    ({ event }) => event?.eventDate && now - new Date(event.eventDate).getTime() <= AFTER_MS && (event.genres?.length ?? 0) > 0,
  )

  if (soon?.event) {
    const when = whenLabel(soon.event.eventDate, now).label
    return (
      <div className="mb-8 border-2 border-[#FF3B00] p-3" style={{ background: "var(--d-card)" }}>
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00]">
          [ Calienta · {when} ]
        </p>
        <p className="mt-1 font-sans text-lg font-black uppercase leading-tight tracking-tight">{soon.event.title}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {soon.event.artists.map((a) => (
            <Link
              key={a.id}
              href={`/descubre/${a.id}`}
              className="min-h-9 border px-2 py-2 font-mono text-[11px] font-bold uppercase tracking-wider hover:bg-[#FF3B00] hover:text-black"
              style={{ borderColor: "var(--d-fg)" }}
            >
              {a.name} →
            </Link>
          ))}
        </div>
      </div>
    )
  }

  if (recent?.event) {
    return (
      <div className="mb-8 border p-3" style={{ background: "var(--d-card)", borderColor: "var(--d-line)" }}>
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00]">[ Después de anoche ]</p>
        <p className="mt-1 font-sans text-lg font-black uppercase leading-tight tracking-tight">
          Si te gustó {recent.event.title}, baja desde aquí
        </p>
        <Link
          href={`/explora?desde=${recent.event.genres.slice(0, 3).join(",")}&nivel=2`}
          className="mt-2 inline-flex min-h-11 items-center border-2 border-black bg-black px-3 font-mono text-xs font-bold uppercase tracking-widest text-white hover:bg-[#FF3B00] hover:text-black"
        >
          [ Bajar al nivel 2 ]
        </Link>
      </div>
    )
  }

  return null
}
