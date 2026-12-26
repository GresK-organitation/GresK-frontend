"use client"

import { useLoad } from "@/hooks/use-load"

export type Coords = { lat: number; lng: number }

// Puerta del Sol, Madrid — usado solo si el navegador deniega o no soporta geolocalización.
const FALLBACK_COORDS: Coords = { lat: 40.4168, lng: -3.7038 }

interface Position {
  coords: Coords
  /** El navegador no puede o no quiere decir dónde está: `coords` es una posición por defecto. */
  denied: boolean
}

function locate(): Promise<Position> {
  return new Promise((resolve) => {
    const fallback = () => resolve({ coords: FALLBACK_COORDS, denied: true })
    if (!("geolocation" in navigator)) return fallback()
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ coords: { lat: coords.latitude, lng: coords.longitude }, denied: false }),
      fallback,
      { enableHighAccuracy: false, timeout: 8000 },
    )
  })
}

export function useGeolocation(): { coords: Coords | null; denied: boolean } {
  const { data } = useLoad("position", locate)
  return { coords: data?.coords ?? null, denied: data?.denied ?? false }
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
