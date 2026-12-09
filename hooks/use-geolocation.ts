"use client"

import { useEffect, useState } from "react"

export type Coords = { lat: number; lng: number }

// Puerta del Sol, Madrid — usado solo si el navegador deniega o no soporta geolocalización.
export const FALLBACK_COORDS: Coords = { lat: 40.4168, lng: -3.7038 }

export function useGeolocation() {
  const [coords, setCoords] = useState<Coords | null>(null)
  const [denied, setDenied] = useState(false)

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setDenied(true)
      setCoords(FALLBACK_COORDS)
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {
        setDenied(true)
        setCoords(FALLBACK_COORDS)
      },
      { enableHighAccuracy: false, timeout: 8000 },
    )
  }, [])

  return { coords, denied }
}

/** Distancia en metros entre dos puntos (haversine). */
export function distanceMeters(a: Coords, b: Coords): number {
  const R = 6371000
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
