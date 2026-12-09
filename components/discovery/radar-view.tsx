"use client"

import { useEffect, useMemo, useState, type ReactNode } from "react"
import dynamic from "next/dynamic"
import { RadarFilterPanel } from "@/components/discovery/radar-filter-panel"
import type { MapEvent } from "@/components/discovery/radar-map"
import { NearbyListItem } from "@/components/discovery/nearby-list-item"
import { Pill } from "@/components/discovery/filter-pill"
import { EmptyBlock, SkeletonBlock, EDITORIAL_BTN, editorialTabClass } from "@/components/ui/editorial"
import { useGeolocation, distanceMeters } from "@/hooks/use-geolocation"
import {
  getNearbyArtists,
  GENRE_LABELS,
  NEARBY_DATE_RANGE_LABELS,
  type NearbyArtistFilters,
  type NearbyArtistResult,
  type NearbyDateRange,
  type MusicGenre,
} from "@/lib/api/discovery"
import { getEvents } from "@/lib/api/events"

// Mapbox pesa mucho: solo se descarga si el usuario pasa a la vista Mapa.
const RadarMap = dynamic(() => import("@/components/discovery/radar-map").then((m) => m.RadarMap), {
  ssr: false,
  loading: () => <SkeletonBlock className="h-[42vh] min-h-64" />,
})

const PREVIEW_COUNT = 5
const DATE_RANGES: NearbyDateRange[] = ["TODAY", "THIS_WEEKEND", "THIS_WEEK"]

/**
 * Sección "Cerca de ti": chips de intención + mapa con eventos + carrusel de tarjetas enlazado al mapa.
 * Con `embedded` se omite la cabecera (la pone la página que lo contiene).
 */
export function RadarView({
  embedded = false,
  leading,
}: {
  embedded?: boolean
  /** Contenido destacado que abre la lista (p. ej. el evento recomendado). */
  leading?: ReactNode
}) {
  const { coords, denied: locationDenied } = useGeolocation()
  const [filters, setFilters] = useState<Omit<NearbyArtistFilters, "lat" | "lng">>({
    radiusMeters: 3000,
    dateRange: "THIS_WEEK",
  })
  const [results, setResults] = useState<NearbyArtistResult[]>([])
  const [filtersWereWidened, setFiltersWereWidened] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [allEvents, setAllEvents] = useState<MapEvent[]>([])
  const [view, setView] = useState<"list" | "map">("list")
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    if (!coords) return

    setLoading(true)
    setError(null)

    getNearbyArtists({ ...filters, lat: coords.lat, lng: coords.lng })
      .then((res) => {
        setResults(res.results)
        setFiltersWereWidened(res.filtersWereWidened)
      })
      .catch(() => setError("No se ha podido buscar artistas cerca de ti."))
      .finally(() => setLoading(false))
  }, [coords, filters])

  // Eventos con coordenadas para pintarlos en el mapa; si falla, el mapa solo muestra tu posición.
  useEffect(() => {
    let cancelled = false
    getEvents({ size: 50 })
      .then((events) => {
        if (cancelled) return
        setAllEvents(
          events
            .filter((e) => e.latitude != null && e.longitude != null)
            .map((e) => ({ id: e.id, title: e.title, latitude: e.latitude!, longitude: e.longitude! })),
        )
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const radius = filters.radiusMeters ?? 3000
  const mapEvents = useMemo(
    () =>
      coords
        ? allEvents.filter((e) => distanceMeters(coords, { lat: e.latitude, lng: e.longitude }) <= radius)
        : [],
    [allEvents, coords, radius],
  )

  const activeGenres = filters.genres ?? []
  function toggleGenre(g: MusicGenre) {
    setFilters((f) => {
      const cur = f.genres ?? []
      return { ...f, genres: cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g] }
    })
  }

  return (
    <div>
      {!embedded && (
        <div className="mb-6 border-b-2 border-black pb-4">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-black/50">{"// CERCA DE TI"}</p>
          <h1 className="mt-1 font-sans text-[1.65rem] font-black uppercase leading-none tracking-tight text-black sm:text-5xl">
            GRESK <span className="text-[#FF3B00]">{"//"}</span> RADAR
          </h1>
        </div>
      )}

      {/* Fecha + filtros + vista */}
      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden">
        <RadarFilterPanel filters={filters} onChange={setFilters} />
        {DATE_RANGES.map((dr) => (
          <Pill key={dr} active={(filters.dateRange ?? "THIS_WEEK") === dr} onClick={() => setFilters((f) => ({ ...f, dateRange: dr }))}>
            {NEARBY_DATE_RANGE_LABELS[dr]}
          </Pill>
        ))}
      </div>

      {activeGenres.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {activeGenres.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => toggleGenre(g)}
              className="inline-flex min-h-8 items-center gap-1.5 bg-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white"
            >
              {GENRE_LABELS[g]} <span aria-hidden>×</span>
              <span className="sr-only">Quitar</span>
            </button>
          ))}
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-2" role="tablist" aria-label="Vista">
        {(["list", "map"] as const).map((v) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={`${editorialTabClass(view === v)} min-h-11`}
          >
            {v === "list" ? "Lista" : "Mapa"}
          </button>
        ))}
      </div>

      {locationDenied && (
        <p className="mb-3 font-mono text-[10px] font-bold uppercase tracking-wide text-black/60">
          [ ! ] Sin ubicación: mostramos Madrid centro.
        </p>
      )}
      {filtersWereWidened && !locationDenied && (
        <p className="mb-3 font-mono text-[10px] font-bold uppercase tracking-wide text-black/60">
          [ ! ] Radio ampliado: no había resultados en el que elegiste.
        </p>
      )}

      {view === "map" && coords && (
        <div className="relative mb-4 h-[42vh] min-h-64 w-full overflow-hidden border border-black md:h-96">
          <RadarMap
            latitude={coords.lat}
            longitude={coords.lng}
            radiusMeters={radius}
            events={mapEvents}
            selectedEventId={selectedEventId}
            onSelectEvent={(id) => {
              setSelectedEventId(id)
              setShowAll(true)
            }}
          />
          <span className="pointer-events-none absolute left-2 top-2 bg-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
            {mapEvents.length} {mapEvents.length === 1 ? "evento" : "eventos"} en {radius / 1000} km
          </span>
        </div>
      )}

      <div className="space-y-3">
        {leading}

        {loading || !coords ? (
          <>
            <SkeletonBlock className="h-24" />
            <SkeletonBlock className="h-24" />
          </>
        ) : error ? (
          <EmptyBlock title="Algo ha fallado" description={error} />
        ) : results.length === 0 ? (
          <div>
            <EmptyBlock
              title="Nada cerca por ahora"
              description="Prueba a ampliar el radio, cambiar de fecha o quitar géneros."
            />
            <button
              type="button"
              className={`${EDITORIAL_BTN} mt-3 min-h-11 w-full`}
              onClick={() => setFilters({ radiusMeters: 5000, dateRange: "THIS_WEEK" })}
            >
              [ AMPLIAR A 5 KM Y LIMPIAR ]
            </button>
          </div>
        ) : (
          <>
            {(showAll ? results : results.slice(0, PREVIEW_COUNT)).map((item) => (
              <NearbyListItem
                key={item.eventId}
                item={item}
                isPlaying={playingId === item.artistId}
                onTogglePlay={() => setPlayingId((cur) => (cur === item.artistId ? null : item.artistId))}
                selected={selectedEventId === item.eventId}
              />
            ))}
            {results.length > PREVIEW_COUNT && (
              <button
                type="button"
                className={`${EDITORIAL_BTN} min-h-11 w-full`}
                onClick={() => setShowAll((v) => !v)}
              >
                {showAll ? "[ VER MENOS ]" : `[ VER LOS ${results.length} ]`}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
