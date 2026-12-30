"use client"

import { useState } from "react"
import { errorMessage } from "@/lib/toast"

/** El envío de un formulario: si está en marcha y, si falla, por qué. `submit` dice si ha ido bien. */
export function useSubmit() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(action: () => Promise<unknown>, failure: string): Promise<boolean> {
    setBusy(true)
    setError(null)
    try {
      await action()
      return true
    } catch (e) {
      setError(errorMessage(e, failure))
      return false
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, setError, submit }
}
