"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronRight, QrCode, X } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { usePlayer } from "@/lib/player-context"
import { dayOfTickets, useEnrichedTickets, useNow, whenLabel } from "@/hooks/use-enriched-tickets"

// Mismas rutas "de consumidor" que la barra inferior; la píldora no tiene sentido donde ya se ve la entrada.
const SHOW_ON = ["/feed", "/explora", "/descubre", "/tendencias", "/tastemakers", "/perfil", "/radar"]
const dismissKey = (ticketId: string) => `gresk_pill_dismissed_${ticketId}`

function isDismissed(ticketId: string): boolean {
  try {
    return sessionStorage.getItem(dismissKey(ticketId)) === "1"
  } catch {
    return false
  }
}

/**
 * Atajo global (solo móvil) a la entrada del día: aparece sobre la barra inferior cuando hay una
 * entrada para hoy o que empieza en ≤ 6 h. Un toque abre su QR; la X la oculta durante la sesión.
 */
export function TicketPill() {
  const { isLoggedIn, role } = useAuth()
  const pathname = usePathname()
  const visibleRoute = SHOW_ON.some((p) => pathname === p || pathname.startsWith(p + "/"))
  const enabled = isLoggedIn && role === "user" && visibleRoute
  const { current: playing } = usePlayer()

  const { tickets } = useEnrichedTickets(enabled)
  const now = useNow()
  const [, bump] = useState(0)

  // Si se descartó en otra pestaña/montaje, que se reevalúe al navegar.
  useEffect(() => bump((n) => n + 1), [pathname])

  if (!enabled) return null
  const dayOf = dayOfTickets(tickets, now)
  const target = dayOf.find(({ ticket }) => !isDismissed(ticket.id))
  if (!target) return null

  const { label, today } = whenLabel(target.event?.eventDate, now)
  const extra = dayOf.length > 1 ? ` · +${dayOf.length - 1}` : ""

  return (
    <div
      className={`pointer-events-none fixed inset-x-3 z-40 md:hidden ${
        // Con el mini reproductor abierto, la entrada sube para no quedar tapada.
        playing ? "bottom-[calc(12.25rem+env(safe-area-inset-bottom))]" : "bottom-[calc(4.75rem+env(safe-area-inset-bottom))]"
      }`}
    >
      <div
        className={`pointer-events-auto flex items-stretch border border-black shadow-[3px_3px_0_0_#000] ${
          today ? "bg-[#FF3B00] text-black" : "bg-black text-white"
        }`}
      >
        <Link
          href={
            dayOf.length > 1
              ? "/my-tickets"
              : `/tickets/${target.ticket.id}?eventId=${target.ticket.eventId}`
          }
          className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-3"
        >
          <QrCode className="h-6 w-6 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-mono text-[11px] font-bold uppercase tracking-widest">
              {label}
              {extra}
            </span>
            <span className="block truncate font-sans text-sm font-black uppercase leading-tight tracking-tight">
              {target.event?.title ?? "Tu entrada"}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0" />
        </Link>
        <button
          type="button"
          aria-label="Ocultar aviso de entrada"
          onClick={() => {
            try {
              dayOf.forEach(({ ticket }) => sessionStorage.setItem(dismissKey(ticket.id), "1"))
            } catch {}
            bump((n) => n + 1)
          }}
          className="flex w-12 shrink-0 items-center justify-center border-l border-black/40"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
