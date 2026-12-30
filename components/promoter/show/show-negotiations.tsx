"use client"

import { useEffect, useState } from "react"
import { NegotiationView } from "@/components/promoter/email/negotiation-view"
import { getShowNegotiations } from "@/lib/api/email"
import type { Negotiation } from "@/lib/api/types/email"

/** Negociaciones de los hilos de la producción (en la pestaña Emails). No se pinta si no hay ninguna. */
export function ShowNegotiations({ showId }: { showId: string }) {
  const [items, setItems] = useState<Negotiation[]>([])

  useEffect(() => {
    let cancelled = false
    getShowNegotiations(showId).then((r) => !cancelled && setItems(r)).catch(() => {})
    return () => { cancelled = true }
  }, [showId])

  if (items.length === 0) return null
  return (
    <section aria-label="Negociaciones" className="mb-6 space-y-4">
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
        Negociaciones · {items.length}
      </p>
      {items.map((n) => (
        <NegotiationView
          key={n.threadId}
          negotiation={n}
          openHref={n.lastEmailId ? `/promoter/emails/${n.lastEmailId}` : undefined}
        />
      ))}
    </section>
  )
}
