"use client"

import { useCallback, useEffect, useEffectEvent, useState } from "react"

interface Settled<T> {
  request: string
  data?: T
  error?: Error
}

/**
 * Carga datos al montar y cada vez que cambia `key` (con `null` no pide nada). Si `key` cambia a medias,
 * la respuesta anterior se descarta.
 *
 * `data` conserva lo último cargado mientras llega lo siguiente: mira `loading` antes de pintarlo.
 */
export function useLoad<T>(key: string | null, load: () => Promise<T>) {
  const [settled, setSettled] = useState<Settled<T> | null>(null)
  const [attempt, setAttempt] = useState(0)
  const request = key === null ? null : `${attempt}:${key}`

  const latest = useEffectEvent(load)

  useEffect(() => {
    if (request === null) return
    let cancelled = false
    latest().then(
      (data) => { if (!cancelled) setSettled({ request, data }) },
      (cause: unknown) => {
        const error = cause instanceof Error ? cause : new Error(String(cause))
        if (!cancelled) setSettled((prev) => ({ request, data: prev?.data, error }))
      },
    )
    return () => { cancelled = true }
  }, [request])

  const done = settled !== null && settled.request === request
  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  /** Cambia los datos ya cargados sin volver a pedirlos (respuesta optimista). */
  const setData = useCallback((update: (data: T) => T) => {
    setSettled((prev) => (prev?.data === undefined ? prev : { ...prev, data: update(prev.data) }))
  }, [])

  return {
    data: settled?.data,
    error: (done && settled.error) || null,
    loading: request !== null && !done,
    reload,
    setData,
  }
}
