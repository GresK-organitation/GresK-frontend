"use client"

import { useParams, useSearchParams } from "next/navigation"
import { getMyArtists } from "@/lib/api/artist"
import { useLoad } from "@/hooks/use-load"
import { loadTourPlan } from "@/lib/promoter/tour-plan"
import { tourGaps, type TourTab } from "@/lib/promoter/tours"
import { EditorialBackLink, EmptyBlock, PromoterPage, SkeletonBlock, editorialTabClass } from "@/components/ui/editorial"
import { AttentionStrip } from "@/components/promoter/list-toolbar"
import { ContactsTab } from "@/components/promoter/tours/contacts-tab"
import { DatesTab } from "@/components/promoter/tours/dates-tab"
import { HotelsTab } from "@/components/promoter/tours/hotels-tab"
import { PartyTab } from "@/components/promoter/tours/party-tab"
import { TourBookTab } from "@/components/promoter/tours/tour-book-tab"
import { TourHeader } from "@/components/promoter/tours/tour-header"
import { TripsTab } from "@/components/promoter/tours/trips-tab"

const TABS: { id: TourTab; label: string }[] = [
  { id: "libro", label: "Libro de gira" },
  { id: "fechas", label: "Fechas" },
  { id: "grupo", label: "Grupo" },
  { id: "viajes", label: "Viajes" },
  { id: "hoteles", label: "Hoteles" },
  { id: "contactos", label: "Contactos" },
]

export default function TourPage() {
  const { id } = useParams<{ id: string }>()
  // La pestaña vive en la dirección (?tab=hoteles): se puede compartir, y los avisos enlazan a la suya.
  const requested = useSearchParams().get("tab")
  const tab = TABS.find((t) => t.id === requested)?.id ?? "libro"
  const { data: plan, error, reload } = useLoad(id, () => loadTourPlan(id))
  const { data: artists } = useLoad("artistas", getMyArtists)

  if (!plan) {
    return (
      <PromoterPage>
        <EditorialBackLink href="/promoter/tours" label="Giras" />
        {error ? <EmptyBlock title={error.message} /> : <><SkeletonBlock className="mb-6 h-32" /><SkeletonBlock className="h-64" /></>}
      </PromoterPage>
    )
  }

  const { tour, members, trips, hotels } = plan
  const counts: Partial<Record<TourTab, number>> = { fechas: tour.legs.length, grupo: members.length, viajes: trips.length, hoteles: hotels.length }
  const gaps = tourGaps(plan).map((gap) => ({ ...gap, id: `${gap.tab}-${gap.title}-${gap.detail}`, href: `?tab=${gap.tab}` }))

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/tours" label="Giras" />
      <TourHeader tour={tour} artistName={artists?.find((a) => a.id === tour.artistId)?.name ?? "Artista"} onChanged={reload} />
      <AttentionStrip items={gaps} />

      <div role="tablist" aria-label="Apartados de la gira" className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={t.id === tab}
            aria-controls={`panel-${t.id}`}
            onClick={() => window.history.replaceState(null, "", `?tab=${t.id}`)}
            className={`shrink-0 ${editorialTabClass(t.id === tab)}`}
          >
            {t.label}{counts[t.id] ? ` · ${counts[t.id]}` : ""}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "libro" && <TourBookTab plan={plan} />}
        {tab === "fechas" && <DatesTab tour={tour} onChanged={reload} />}
        {tab === "grupo" && <PartyTab plan={plan} onChanged={reload} />}
        {tab === "viajes" && <TripsTab plan={plan} onChanged={reload} />}
        {tab === "hoteles" && <HotelsTab plan={plan} onChanged={reload} />}
        {tab === "contactos" && <ContactsTab tour={tour} onChanged={reload} />}
      </div>
    </PromoterPage>
  )
}
