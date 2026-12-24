"use client"

import { useEffect, useMemo, useRef } from "react"
import Map, { Marker, Source, Layer, type MapRef } from "react-map-gl/mapbox"
import "mapbox-gl/dist/mapbox-gl.css"
import type { Feature, Polygon } from "geojson"

export type MapEvent = {
  id: string
  title: string
  latitude: number
  longitude: number
}

function buildRadiusCircle(lat: number, lng: number, radiusMeters: number): Feature<Polygon> {
  const points = 64
  const coords: [number, number][] = []
  const earthRadius = 6371000
  const latRad = (lat * Math.PI) / 180

  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * 2 * Math.PI
    const dx = radiusMeters * Math.cos(angle)
    const dy = radiusMeters * Math.sin(angle)
    const dLat = (dy / earthRadius) * (180 / Math.PI)
    const dLng = (dx / (earthRadius * Math.cos(latRad))) * (180 / Math.PI)
    coords.push([lng + dLng, lat + dLat])
  }

  return {
    type: "Feature",
    properties: {},
    geometry: { type: "Polygon", coordinates: [coords] },
  }
}

export function RadarMap({
  latitude,
  longitude,
  radiusMeters,
  events = [],
  selectedEventId = null,
  onSelectEvent,
}: {
  latitude: number
  longitude: number
  radiusMeters: number
  events?: MapEvent[]
  selectedEventId?: string | null
  onSelectEvent?: (eventId: string) => void
}) {
  const mapRef = useRef<MapRef>(null)
  const circle = useMemo(() => buildRadiusCircle(latitude, longitude, radiusMeters), [latitude, longitude, radiusMeters])
  const zoom = radiusMeters <= 1000 ? 13.5 : radiusMeters <= 3000 ? 12 : 11

  // Al elegir un evento (tarjeta o marcador) el mapa se desplaza suavemente hasta él.
  useEffect(() => {
    const target = events.find((e) => e.id === selectedEventId)
    if (!target) return
    mapRef.current?.flyTo({ center: [target.longitude, target.latitude], duration: 600 })
  }, [selectedEventId, events])

  return (
    <Map
      ref={mapRef}
      mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
      initialViewState={{ longitude, latitude, zoom }}
      style={{ width: "100%", height: "100%" }}
      mapStyle="mapbox://styles/mapbox/light-v11"
      reuseMaps
    >
      <Source id="radar-radius" type="geojson" data={circle}>
        <Layer id="radar-radius-fill" type="fill" paint={{ "fill-color": "#000000", "fill-opacity": 0.05 }} />
        <Layer
          id="radar-radius-line"
          type="line"
          paint={{ "line-color": "#000000", "line-width": 1.5, "line-dasharray": [2, 2] }}
        />
      </Source>

      {events.map((e) => {
        const selected = e.id === selectedEventId
        return (
          <Marker key={e.id} longitude={e.longitude} latitude={e.latitude} anchor="center">
            <button
              type="button"
              aria-label={e.title}
              onClick={() => onSelectEvent?.(e.id)}
              className={`block border-2 border-black transition-all ${
                selected ? "h-6 w-6 animate-pulse bg-[#FF3B00]" : "h-4 w-4 bg-black hover:bg-[#FF3B00]"
              }`}
            />
          </Marker>
        )
      })}

      <Marker longitude={longitude} latitude={latitude} anchor="center">
        <div className="relative flex h-4 w-4 items-center justify-center">
          <span className="absolute h-4 w-4 animate-ping rounded-full bg-[#FF3B00]/40" />
          <span className="relative h-2.5 w-2.5 rounded-full border-2 border-white bg-[#FF3B00]" />
        </div>
      </Marker>
    </Map>
  )
}
