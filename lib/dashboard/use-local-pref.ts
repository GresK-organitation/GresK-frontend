"use client"

import { useCallback, useMemo, useSyncExternalStore } from "react"

const EVENT = "gresk:localpref"

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/**
 * Preferencia por-navegador guardada en localStorage (hidratación segura: en el
 * servidor devuelve `fallback`). `fallback` debe ser una constante estable.
 */
export function useLocalPref<T>(key: string, fallback: T): [T, (next: T | ((prev: T) => T)) => void] {
  const subscribe = useCallback(
    (cb: () => void) => {
      const onStorage = (e: StorageEvent) => {
        if (e.key === key || e.key === null) cb()
      }
      window.addEventListener("storage", onStorage)
      window.addEventListener(EVENT, cb)
      return () => {
        window.removeEventListener("storage", onStorage)
        window.removeEventListener(EVENT, cb)
      }
    },
    [key],
  )
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null)

  const value = useMemo<T>(() => {
    if (raw == null) return fallback
    try {
      return JSON.parse(raw) as T
    } catch {
      return fallback
    }
  }, [raw, fallback])

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      let prev = fallback
      const current = read(key)
      if (current != null) {
        try { prev = JSON.parse(current) as T } catch { /* valor corrupto: se parte del fallback */ }
      }
      const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next
      try {
        localStorage.setItem(key, JSON.stringify(resolved))
      } catch { /* localStorage no disponible */ }
      window.dispatchEvent(new Event(EVENT))
    },
    [key, fallback],
  )

  return [value, set]
}
