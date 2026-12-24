"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { getShows } from "@/lib/api/show"
import type { ShowResponse } from "@/lib/api/types/show"
import { getUnassigned, notifyUnassignedChanged } from "@/lib/api/overview"
import type { OverviewContract, OverviewEmail } from "@/lib/api/types/overview"
import { getSuggestedShows, linkEmail } from "@/lib/api/email"
import type { ShowSuggestion } from "@/lib/api/types/email"
import { linkContract } from "@/lib/api/contract"
import { errorMessage, toast } from "@/lib/toast"
import { HelpTip } from "@/components/ui/help-tip"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SectionHeading,
  SkeletonBlock,
} from "@/components/ui/editorial"

const SUGGESTION_LOOKUPS = 15
const SELECT = "max-w-48 border border-black bg-white px-2 py-2 text-sm font-semibold text-black outline-none focus:bg-[#F4F1EA]"

type Target = { showId: string } | { general: true }

export default function UnassignedPage() {
  const [emails, setEmails] = useState<OverviewEmail[] | null>(null)
  const [contracts, setContracts] = useState<OverviewContract[] | null>(null)
  const [shows, setShows] = useState<ShowResponse[]>([])
  const [suggestions, setSuggestions] = useState<Record<string, ShowSuggestion[]>>({})
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const [queue, allShows] = await Promise.all([getUnassigned(), getShows().catch(() => [] as ShowResponse[])])
      setEmails(queue.emails)
      setContracts(queue.contracts)
      setShows(allShows.filter((s) => s.status !== "CANCELADO" && s.status !== "LIQUIDADO"))

      // Sugerencias solo para los primeros correos: es una ayuda, no debe retrasar la pantalla.
      const results = await Promise.allSettled(queue.emails.slice(0, SUGGESTION_LOOKUPS).map((e) => getSuggestedShows(e.id)))
      const map: Record<string, ShowSuggestion[]> = {}
      results.forEach((r, i) => { if (r.status === "fulfilled" && r.value.length > 0) map[queue.emails[i].id] = r.value })
      setSuggestions(map)
    } catch (e) {
      setError(errorMessage(e, "No se pudo cargar la cola. Inténtalo de nuevo."))
    }
  }, [])

  useEffect(() => { void load() }, [load])

  async function assign(kind: "email" | "contract", id: string, target: Target, okMessage: string) {
    setBusyId(id)
    try {
      if (kind === "email") {
        await linkEmail(id, target)
        setEmails((prev) => prev && prev.filter((e) => e.id !== id))
      } else {
        await linkContract(id, target)
        setContracts((prev) => prev && prev.filter((c) => c.id !== id))
      }
      toast.success(okMessage)
      notifyUnassignedChanged()
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo asignar."))
    } finally {
      setBusyId(null)
    }
  }

  const loading = emails === null && contracts === null && !error
  const total = (emails?.length ?? 0) + (contracts?.length ?? 0)

  return (
    <PromoterPage>
      <EditorialPageTitle
        eyebrow="Papeleo"
        title="Sin asignar"
        help={<HelpTip term="sinasignar" />}
        description="Correos y contratos que aún no sabes de qué producción son. Asígnalos a una, o márcalos como generales si no pertenecen a ninguna."
      />

      {error && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-[#FF3B00] bg-white px-4 py-3">
          <p className="text-sm font-semibold text-[#FF3B00]">{error}</p>
          <button onClick={() => void load()} className={EDITORIAL_BTN}>Reintentar</button>
        </div>
      )}
      {loading && <SkeletonBlock className="h-48" />}

      {!loading && !error && total === 0 && (
        <EmptyBlock title="Todo asignado" description="No hay correos ni contratos pendientes de asignar." />
      )}

      {emails && emails.length > 0 && (
        <section className="mb-12">
          <SectionHeading index="01" title={`Emails · ${emails.length}`} />
          <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
            {emails.map((e) => {
              const best = suggestions[e.id]?.[0]
              return (
                <li key={e.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                  <Link href={`/promoter/emails/${e.id}`} className="min-w-0 flex-1 hover:underline">
                    <p className="truncate text-sm font-bold text-black">{e.subject || "(sin asunto)"}</p>
                    <p className="truncate text-xs text-black/65">
                      {e.fromName || e.fromAddress} · {new Date(e.receivedAt).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}
                    </p>
                    {best && <p className="mt-1 text-xs text-black/65">{best.reasons.join(" · ")}</p>}
                  </Link>
                  <div className="flex flex-wrap items-center gap-2">
                    {best && (
                      <button
                        onClick={() => assign("email", e.id, { showId: best.showId }, `Vinculado a «${best.name}».`)}
                        disabled={busyId === e.id}
                        className={EDITORIAL_BTN_INVERSE}
                      >
                        Es de «{best.name}»{best.confidence === "ALTA" ? "" : " (¿seguro?)"}
                      </button>
                    )}
                    <ShowSelect shows={shows} disabled={busyId === e.id}
                      onPick={(showId, name) => assign("email", e.id, { showId }, `Vinculado a «${name}».`)} />
                    <button onClick={() => assign("email", e.id, { general: true }, "Marcado como general.")}
                      disabled={busyId === e.id} className={EDITORIAL_BTN}>
                      General
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {contracts && contracts.length > 0 && (
        <section className="mb-12">
          <SectionHeading index="02" title={`Contratos · ${contracts.length}`} />
          <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
            {contracts.map((c) => (
              <li key={c.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                <Link href={`/promoter/contracts/${c.id}`} className="min-w-0 flex-1 hover:underline">
                  <p className="truncate text-sm font-bold text-black">{c.referenceNumber}</p>
                  <p className="truncate text-xs text-black/65">{c.partyBName ?? "Sin contraparte"}</p>
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                  <ShowSelect shows={shows} disabled={busyId === c.id}
                    onPick={(showId, name) => assign("contract", c.id, { showId }, `Vinculado a «${name}».`)} />
                  <button onClick={() => assign("contract", c.id, { general: true }, "Marcado como general.")}
                    disabled={busyId === c.id} className={EDITORIAL_BTN}>
                    General
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </PromoterPage>
  )
}

function ShowSelect({
  shows,
  disabled,
  onPick,
}: {
  shows: ShowResponse[]
  disabled: boolean
  onPick: (showId: string, name: string) => void
}) {
  return (
    <select
      aria-label="Elegir producción"
      defaultValue=""
      disabled={disabled || shows.length === 0}
      onChange={(ev) => {
        const show = shows.find((s) => s.id === ev.target.value)
        if (show) onPick(show.id, show.name || "Sin nombre")
        ev.target.value = ""
      }}
      className={SELECT}
    >
      <option value="">Elegir producción…</option>
      {shows.map((s) => (
        <option key={s.id} value={s.id}>{s.name || "Sin nombre"}</option>
      ))}
    </select>
  )
}
