"use client"

import { useSyncExternalStore } from "react"

const subscribe = () => () => {}

/** `false` en el servidor y en la primera pintura; `true` cuando ya se puede leer lo que solo existe en el navegador. */
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false)
}
