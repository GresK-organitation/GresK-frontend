"use client"

import { HelpTip } from "@/components/ui/help-tip"
import { EditorialPageTitle, PromoterPage } from "@/components/ui/editorial"
import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Flame, Loader2, AlertCircle, Music2, BadgeCheck } from "lucide-react"
import { useLoad } from "@/hooks/use-load"
import { getPromoterBringThemLeads } from "@/lib/api/promoter"
import { BRUTAL_CARD } from "@/lib/promoter/brutal"

export default function PromoterBringThemPage() {
  const [citySlug, setCitySlug] = useState("")
  const [minVotes, setMinVotes] = useState("")
  /** Lo que se pidió al pulsar «Filtrar»; escribir en los campos no busca. */
  const [filters, setFilters] = useState({ citySlug: "", minVotes: "" })
  const { data: leads = [], error, loading, reload } = useLoad(JSON.stringify(filters), () =>
    getPromoterBringThemLeads({
      citySlug: filters.citySlug || undefined,
      minVotes: filters.minVotes ? Number(filters.minVotes) : undefined,
    }),
  )

  return (
    <PromoterPage>
        <EditorialPageTitle
          eyebrow="Panel de promotora"
          title="Bring Them"
          help={<HelpTip term="bringthem" />}
          description="Artistas que la gente pide que toquen en tu ciudad, ordenados por demanda."
        />

        {/* Filters */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setFilters({ citySlug: citySlug.trim(), minVotes: minVotes.trim() })
            reload()
          }}
          className="mb-6 flex flex-wrap items-center gap-3"
        >
          <input
            aria-label="Ciudad"
            value={citySlug}
            onChange={(e) => setCitySlug(e.target.value)}
            placeholder="Ciudad (por defecto, la tuya)"
            className="rounded-full border border-gray-200 bg-white px-4 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black"
          />
          <input
            aria-label="Votos mínimos"
            value={minVotes}
            onChange={(e) => setMinVotes(e.target.value.replace(/\D/g, ""))}
            placeholder="Votos mínimos"
            inputMode="numeric"
            className="w-40 rounded-full border border-gray-200 bg-white px-4 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black"
          />
          <button
            type="submit"
            className="rounded-full bg-black px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-gray-800"
          >
            Filtrar
          </button>
        </form>

        {/* Content */}
        {loading && (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-gray-600" />
          </div>
        )}

        {!loading && error && (
          <div className="flex items-center gap-3 rounded-3xl border border-gray-200 bg-gray-50 p-6 text-sm text-gray-600">
            <AlertCircle className="h-5 w-5 shrink-0" />
            No se pudo cargar la demanda de Bring Them
          </div>
        )}

        {!loading && !error && leads.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-black py-20">
            <Flame className="mb-4 h-10 w-10 text-gray-500" />
            <p className="font-black text-black">Sin demanda todavía</p>
            <p className="mt-1 text-sm text-gray-600">
              Cuando la gente pida artistas en tu ciudad, aparecerán aquí.
            </p>
          </div>
        )}

        {!loading && !error && leads.length > 0 && (
          <div className="space-y-4">
            {leads.map((lead) => (
              <div key={lead.artistId} className={`flex items-center gap-4 p-5 ${BRUTAL_CARD}`}>
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                  {lead.imageUrl ? (
                    <Image src={lead.imageUrl} alt={lead.artistName} fill sizes="56px" className="object-cover grayscale" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Music2 className="h-5 w-5 text-gray-500" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-black text-black">{lead.artistName}</h3>
                  <p className="text-xs text-gray-600">{lead.cityDisplayName}</p>
                  {lead.verifiedAttendeeCount > 0 && (
                    <p className="mt-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-gray-600">
                      <BadgeCheck className="h-3 w-3" />
                      {lead.verifiedAttendeeCount} de {lead.activeCount} ya han ido a un concierto verificado ·{" "}
                      {Math.round(lead.verifiedAttendeeShare * 100)}%
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <p className="text-xl font-black text-black">{lead.activeCount}</p>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-gray-600">votos</p>
                  </div>
                  <Link
                    href={`/descubre/${lead.artistId}`}
                    className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-bold uppercase tracking-widest text-black hover:border-black"
                  >
                    Ver ficha
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
    </PromoterPage>
  )
}
