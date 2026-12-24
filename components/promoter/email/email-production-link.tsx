"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, Loader2 } from "lucide-react"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD } from "@/components/ui/editorial"
import { getSuggestedShows, linkEmail } from "@/lib/api/email"
import type { EmailDetailResponse, ShowSuggestion } from "@/lib/api/types/email"
import { getShow } from "@/lib/api/show"
import { notifyUnassignedChanged } from "@/lib/api/overview"
import { errorMessage, toast } from "@/lib/toast"

/**
 * Enlace del email con su producción. Si ya está vinculado, lleva a los emails de esa producción;
 * si no, ofrece las producciones sugeridas (la promotora confirma) o marcarlo como general.
 * El vínculo se aplica a todo el hilo.
 */
export function EmailProductionLink({
  email,
  onChanged,
}: {
  email: EmailDetailResponse
  onChanged: (updated: EmailDetailResponse) => void
}) {
  const [showName, setShowName] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<ShowSuggestion[]>([])
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    if (email.showId) {
      getShow(email.showId).then((s) => !cancelled && setShowName(s.name)).catch(() => {})
    } else if (email.linkStatus === "UNASSIGNED") {
      getSuggestedShows(email.id).then((r) => !cancelled && setSuggestions(r.slice(0, 3))).catch(() => {})
    }
    return () => { cancelled = true }
  }, [email.id, email.showId, email.linkStatus])

  async function link(target: { showId: string } | { general: true }, key: string) {
    setBusy(key)
    try {
      const updated = await linkEmail(email.id, target)
      toast.success("general" in target ? "Marcado como general (todo el hilo)." : "Vinculado a la producción (todo el hilo).")
      notifyUnassignedChanged()
      onChanged(updated)
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo vincular."))
    } finally {
      setBusy(null)
    }
  }

  if (email.showId) {
    return (
      <div className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 ${EDITORIAL_CARD}`}>
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Producción vinculada</p>
          <p className="truncate text-sm font-bold text-black">{showName ?? "Cargando…"}</p>
        </div>
        <Link href={`/promoter/shows/${email.showId}?tab=emails`} className={EDITORIAL_BTN_INVERSE}>
          Ver emails de la producción
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    )
  }

  if (email.linkStatus === "GENERAL") {
    return (
      <div className={`px-6 py-4 text-sm font-medium text-black/65 ${EDITORIAL_CARD}`}>
        Marcado como <span className="font-bold text-black">general</span>: no pertenece a ninguna producción.
      </div>
    )
  }

  return (
    <div className={`px-6 py-4 ${EDITORIAL_CARD}`}>
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">Sin producción asignada</p>
      <p className="mt-1 text-sm font-medium text-black/65">
        Vincula este email para que aparezca con el resto de la producción. Se aplica a todo el hilo.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {suggestions.map((s) => (
          <button
            key={s.showId}
            onClick={() => link({ showId: s.showId }, s.showId)}
            disabled={busy !== null}
            className={EDITORIAL_BTN}
            title={s.reasons.join(" · ")}
          >
            {busy === s.showId && <Loader2 className="h-3 w-3 animate-spin" />}
            {s.name}
          </button>
        ))}
        <Link href="/promoter/unassigned" className={EDITORIAL_BTN}>Elegir otra producción</Link>
        <button onClick={() => link({ general: true }, "general")} disabled={busy !== null} className={EDITORIAL_BTN}>
          No pertenece a ninguna
        </button>
      </div>
    </div>
  )
}
