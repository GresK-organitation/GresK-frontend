"use client"

import { useCallback, useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { PosterShelf, ShelfTitle } from "@/components/fan/explora/shelves"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_INPUT, SkeletonBlock } from "@/components/ui/editorial"
import { useGeolocation, type Coords } from "@/hooks/use-geolocation"
import type { EventResponse } from "@/lib/api/types/event"

const MAP_RADIUS = 5000

// Mapbox pesa mucho: solo se descarga si el usuario abre el mapa.
const RadarMap = dynamic(() => import("@/components/fan/discovery/radar-map").then((m) => m.RadarMap), {
  ssr: false,
  loading: () => <SkeletonBlock className="h-72" />,
})

/** Pide la ubicación; solo se monta cuando el usuario toca el botón. */
function Locator({ onResult }: { onResult: (coords: Coords | null) => void }) {
  const { coords, denied } = useGeolocation()
  useEffect(() => {
    if (coords) onResult(denied ? null : coords)
  }, [coords, denied, onResult])
  return null
}

const LINK = "min-h-11 font-mono text-[11px] font-bold uppercase tracking-wider text-black underline underline-offset-4"

/** Conciertos de la semana en la ciudad elegida; con ubicación, del más cercano al más lejano. */
export function GigsSection({ thisWeek, distances, city, onCity, coords, onCoords }: {
  thisWeek: EventResponse[]
  distances: Map<string, number>
  city: string
  onCity: (city: string) => void
  coords: Coords | null
  onCoords: (coords: Coords | null) => void
}) {
  const [cityDraft, setCityDraft] = useState("")
  const [cityOpen, setCityOpen] = useState(false)
  const [locating, setLocating] = useState(false)
  const [locationDenied, setLocationDenied] = useState(false)
  const [showMap, setShowMap] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)

  function applyCity(next: string) {
    onCity(next)
    setCityOpen(false)
  }

  function toggleCity() {
    setCityDraft(city)
    setCityOpen((o) => !o)
  }

  const onLocated = useCallback((result: Coords | null) => {
    onCoords(result)
    setLocationDenied(!result)
  }, [onCoords])

  const gigs = thisWeek.filter((e) => !city || e.city?.toLowerCase().includes(city.toLowerCase()))
  if (coords) gigs.sort((a, b) => (distances.get(a.id) ?? Infinity) - (distances.get(b.id) ?? Infinity))
  const shownGigs = gigs.slice(0, 10)
  const mapEvents = shownGigs
    .filter((e) => e.latitude != null && e.longitude != null)
    .map((e) => ({ id: e.id, title: e.title, latitude: e.latitude!, longitude: e.longitude! }))
  const mapCenter = coords ?? (mapEvents[0] ? { lat: mapEvents[0].latitude, lng: mapEvents[0].longitude } : null)

  return (
    <section aria-label="Conciertos de la semana">
      <ShelfTitle>{coords || city ? "Tocan cerca esta semana" : "Tocan esta semana"}</ShelfTitle>
      <div className="mb-2 flex flex-wrap items-center gap-x-4">
        <button type="button" onClick={toggleCity} aria-expanded={cityOpen} className={LINK}>
          {city ? `En ${city}` : "Cualquier ciudad"} · cambiar
        </button>
        {!coords && (
          <button type="button" onClick={() => setLocating(true)} disabled={locating} className={LINK}>
            {locationDenied ? "Ubicación no disponible" : locating ? "Buscando…" : "Usar mi ubicación"}
          </button>
        )}
        {mapCenter && mapEvents.length > 0 && (
          <button type="button" onClick={() => setShowMap((v) => !v)} aria-expanded={showMap} className={LINK}>
            {showMap ? "Ocultar mapa" : "Mapa"}
          </button>
        )}
      </div>
      {locating && !coords && !locationDenied && <Locator onResult={onLocated} />}

      {cityOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            applyCity(cityDraft)
          }}
          className="mb-3 flex gap-2"
        >
          <input
            autoFocus
            value={cityDraft}
            onChange={(e) => setCityDraft(e.target.value)}
            placeholder="Escribe una ciudad"
            aria-label="Ciudad"
            className={EDITORIAL_INPUT}
          />
          <button type="submit" className={`${EDITORIAL_BTN_INVERSE} shrink-0`}>
            Ver
          </button>
          {city && (
            <button type="button" onClick={() => applyCity("")} className={`${EDITORIAL_BTN} shrink-0`}>
              Quitar
            </button>
          )}
        </form>
      )}

      {showMap && mapCenter && (
        <div className="mb-3 h-72 overflow-hidden border border-black">
          <RadarMap
            latitude={mapCenter.lat}
            longitude={mapCenter.lng}
            radiusMeters={MAP_RADIUS}
            events={mapEvents}
            selectedEventId={selectedEventId}
            onSelectEvent={setSelectedEventId}
          />
        </div>
      )}

      {shownGigs.length > 0 ? (
        <PosterShelf events={shownGigs} distances={distances} />
      ) : (
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-black/65">
          Nadie toca aquí esta semana
        </p>
      )}
    </section>
  )
}
