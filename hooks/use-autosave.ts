"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { errorMessage, toast } from "@/lib/toast"

export type SaveState = "saved" | "pending" | "error"

/** Pausa tras la última tecla antes de guardar. */
const AUTOSAVE_MS = 800

/**
 * Guardado automático. `schedule(valor)` guarda tras una pausa; `flush()` guarda ya (antes de una acción
 * que dependa de ello). Las escrituras van en fila y, si una falla, el valor sigue pendiente.
 */
export function useAutosave<T>(save: (value: T) => Promise<void>) {
  const [state, setState] = useState<SaveState>("saved")
  const pending = useRef<{ value: T } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const saveRef = useRef(save)
  useEffect(() => { saveRef.current = save })

  const flush = useCallback((): Promise<void> => {
    if (timer.current) clearTimeout(timer.current)
    const run = async () => {
      const next = pending.current
      if (!next) return
      pending.current = null
      try {
        await saveRef.current(next.value)
        if (!pending.current) setState("saved")
      } catch (e) {
        pending.current ??= next
        setState("error")
        toast.error(errorMessage(e, "No se pudieron guardar los cambios"))
        throw e
      }
    }
    const result = queue.current.then(run, run)
    queue.current = result.catch(() => undefined)
    return result
  }, [])

  const schedule = useCallback((value: T) => {
    pending.current = { value }
    setState("pending")
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => void flush().catch(() => undefined), AUTOSAVE_MS)
  }, [flush])

  // Al salir de la página se guarda lo que quede; al cerrar la pestaña, el navegador avisa.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (pending.current) e.preventDefault() }
    window.addEventListener("beforeunload", warn)
    return () => {
      window.removeEventListener("beforeunload", warn)
      void flush().catch(() => undefined)
    }
  }, [flush])

  return { state, schedule, flush }
}
