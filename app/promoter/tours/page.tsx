"use client"

import { useState } from "react"
import Link from "next/link"
import { getMyArtists } from "@/lib/api/artist"
import { getTours } from "@/lib/api/logistics"
import type { TourResponse, TourStatus } from "@/lib/api/types/logistics"
import { useLoad } from "@/hooks/use-load"
import { formatRange, TOUR_STATUS } from "@/lib/promoter/tours"
import {
  EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, EditorialPageTitle, EmptyBlock, PromoterPage, SkeletonBlock, editorialStatusBadge,
} from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import { FILTER_FIELD, ListToolbar, normalize } from "@/components/promoter/list-toolbar"
import { SectionTabs, TOUR_TABS } from "@/components/promoter/section-tabs"

type Tab = "all" | TourStatus

const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "PLANNED", label: "Planificadas" },
  { id: "ACTIVE", label: "En marcha" },
  { id: "COMPLETED", label: "Terminadas" },
  { id: "CANCELLED", label: "Canceladas" },
]

export default function ToursPage() {
  const { data, error } = useLoad("giras", async () => {
    const [tours, artists] = await Promise.all([getTours(), getMyArtists()])
    return { tours, artists }
  })
  const [tab, setTab] = useState<Tab>("all")
  const [query, setQuery] = useState("")
  const [artistId, setArtistId] = useState("all")

  const artistName = (id: string) => data?.artists.find((a) => a.id === id)?.name ?? "Artista"
  const matching = (data?.tours ?? []).filter((t) =>
    (artistId === "all" || t.artistId === artistId)
    && normalize([t.name, artistName(t.artistId), ...t.legs.map((l) => `${l.venueName} ${l.venueCity ?? ""}`)].join(" ")).includes(normalize(query.trim())))
  const shown = matching.filter((t) => tab === "all" || t.status === tab)

  return (
    <PromoterPage>
      <SectionTabs tabs={TOUR_TABS} />
      <EditorialPageTitle
        eyebrow="Panel de promotora"
        title="Giras"
        help={<HelpTip term="librodegira" />}
        description="Quién viaja, cómo llega y dónde duerme. Todo acaba en un libro de gira para el grupo."
        action={<Link href="/promoter/tours/new" className={EDITORIAL_BTN_INVERSE}>+ Nueva gira</Link>}
      />

      {!data && !error && <div className="space-y-3"><SkeletonBlock className="h-24" /><SkeletonBlock className="h-24" /></div>}
      {error && <EmptyBlock title={error.message} />}

      {data && !error && data.tours.length === 0 && (
        <EmptyBlock
          title="Sin giras"
          description="Junta varias fechas de un artista y organiza el viaje: grupo, trayectos, hoteles y habitaciones."
          action={{ label: "+ Nueva gira", href: "/promoter/tours/new" }}
        />
      )}

      {data && data.tours.length > 0 && (
        <>
          <ListToolbar<Tab>
            tabs={TABS.map((t) => ({ ...t, count: t.id === "all" ? matching.length : matching.filter((x) => x.status === t.id).length }))}
            tab={tab}
            onTab={setTab}
            query={query}
            onQuery={setQuery}
            searchLabel="Buscar por gira, artista, sala o ciudad"
            activeFilters={Number(artistId !== "all")}
            onClearFilters={() => setArtistId("all")}
          >
            <select aria-label="Filtrar por artista" value={artistId} onChange={(e) => setArtistId(e.target.value)} className={FILTER_FIELD}>
              <option value="all">Todos los artistas</option>
              {data.artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </ListToolbar>
          {shown.length === 0 && <EmptyBlock title="Sin resultados" description="Ninguna gira coincide con la búsqueda o los filtros." />}
          <ul className="space-y-3">
            {shown.map((tour) => <TourRow key={tour.id} tour={tour} artist={artistName(tour.artistId)} />)}
          </ul>
        </>
      )}
    </PromoterPage>
  )
}

function TourRow({ tour, artist }: { tour: TourResponse; artist: string }) {
  const status = TOUR_STATUS[tour.status]
  const cities = [...new Set(tour.legs.map((l) => l.venueCity ?? l.venueName))]
  return (
    <li className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${EDITORIAL_CARD}`}>
      <div className="min-w-0 flex-1">
        <span className={editorialStatusBadge(status.tone)}>{status.label}</span>
        <Link href={`/promoter/tours/${tour.id}`} className="mt-1 block break-words text-base font-black text-black hover:underline">{tour.name}</Link>
        <p className="mt-0.5 text-sm text-black/70">{artist} · {formatRange(tour.startDate, tour.endDate)}</p>
        <p className="text-sm text-black/70">
          {tour.legs.length === 0 ? "Sin fechas todavía" : `${tour.legs.length === 1 ? "1 concierto" : `${tour.legs.length} conciertos`}: ${cities.join(", ")}`}
        </p>
      </div>
      <Link href={`/promoter/tours/${tour.id}`} aria-label={`Abrir ${tour.name}`} className={`${EDITORIAL_BTN} shrink-0`}>Abrir</Link>
    </li>
  )
}
