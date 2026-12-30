"use client"

import { useMemo, useSyncExternalStore } from "react"

function objectUrlStore(file: File | null) {
  let url: string | null = null
  return {
    subscribe(notify: () => void) {
      url = file && URL.createObjectURL(file)
      notify()
      return () => {
        if (url) URL.revokeObjectURL(url)
        url = null
      }
    },
    current: () => url,
  }
}

/** Dirección temporal para previsualizar un fichero elegido por el usuario; se libera sola al cambiarlo o al salir. */
export function useObjectUrl(file: File | null): string | null {
  const store = useMemo(() => objectUrlStore(file), [file])
  return useSyncExternalStore(store.subscribe, store.current, () => null)
}
