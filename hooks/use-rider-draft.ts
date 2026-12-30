import { useCallback, useEffect, useRef, useState } from "react"
import { updateRider } from "@/lib/api/rider"
import type { RiderResponse } from "@/lib/api/types/rider"
import { errorMessage, toast } from "@/lib/toast"
import type { SaveState } from "@/hooks/use-autosave"
import { toPayload, type RiderDraft } from "@/components/promoter/rider/draft"

/** Pausa tras la última tecla antes de guardar. */
const AUTOSAVE_MS = 800

/** Autoguardado del rider. `enqueue` pone en la misma fila cualquier otra escritura sobre él. */
export function useRiderDraft(riderId: string, onSaved: (rider: RiderResponse) => void) {
  const [draft, setDraft] = useState<RiderDraft | null>(null)
  const [saveState, setSaveState] = useState<SaveState>("saved")

  // Todas las escrituras van en fila: dos a la vez sobre el mismo rider se pisarían.
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const next = queue.current.then(task, task)
    queue.current = next.catch(() => undefined)
    return next
  }, [])

  const unsaved = useRef<RiderDraft | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  /** Guarda ya lo que haya pendiente. */
  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current)
    const pending = unsaved.current
    if (!pending) return
    unsaved.current = null
    try {
      const updated = await enqueue(() => updateRider(riderId, toPayload(pending)))
      onSaved(updated)
      if (!unsaved.current) setSaveState("saved")
    } catch (e) {
      unsaved.current ??= pending
      setSaveState("error")
      toast.error(errorMessage(e, "No se pudieron guardar los cambios"))
      throw e
    }
  }, [enqueue, riderId, onSaved])

  function change(patch: Partial<RiderDraft>) {
    setDraft((current) => {
      if (!current) return current
      const next = { ...current, ...patch }
      unsaved.current = next
      return next
    })
    setSaveState("pending")
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => void flush().catch(() => undefined), AUTOSAVE_MS)
  }

  // Al salir de la página se guarda lo que quede; al cerrar la pestaña, el navegador avisa.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (unsaved.current) e.preventDefault() }
    window.addEventListener("beforeunload", warn)
    return () => {
      window.removeEventListener("beforeunload", warn)
      void flush().catch(() => undefined)
    }
  }, [flush])

  return { draft, setDraft, change, flush, enqueue, saveState }
}
