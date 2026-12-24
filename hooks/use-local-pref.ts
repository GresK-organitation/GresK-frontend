"use client"

import { useCallback, useMemo, useSyncExternalStore } from "react"

const EVENT = "gresk:localpref"

/** Lo guardado cuando el navegador no deja usar localStorage: dura lo que dure la página. */
const memory = new Map<string, string>()

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return memory.get(key) ?? null
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    memory.set(key, value)
  }
  window.dispatchEvent(new Event(EVENT))
}

/** Texto guardado en este navegador, tal cual (`null` si no hay nada, y siempre en el servidor). */
export function useLocalText(key: string): [string | null, (next: string) => void] {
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
  const set = useCallback((next: string) => write(key, next), [key])
  return [raw, set]
}

function parse<T>(raw: string | null, fallback: T): T {
  if (raw == null) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/**
 * Preferencia por-navegador guardada en localStorage como JSON (hidratación segura: en el
 * servidor devuelve `fallback`). `fallback` debe ser una constante estable.
 */
export function useLocalPref<T>(key: string, fallback: T): [T, (next: T | ((prev: T) => T)) => void] {
  const [raw, setRaw] = useLocalText(key)
  const value = useMemo<T>(() => parse(raw, fallback), [raw, fallback])

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved = typeof next === "function" ? (next as (p: T) => T)(parse(read(key), fallback)) : next
      setRaw(JSON.stringify(resolved))
    },
    [key, fallback, setRaw],
  )

  return [value, set]
}
