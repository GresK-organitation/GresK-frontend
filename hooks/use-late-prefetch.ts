"use client"

import { useEffect, useState } from "react"

const WAIT_MS = 3000

/**
 * Para el `prefetch` de los enlaces fijos: descarga las otras pantallas cuando la actual ya ha tenido tiempo
 * de pintarse, para que en móvil no compitan por la red. Mientras tanto los enlaces funcionan igual.
 */
export function useLatePrefetch(): false | undefined {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setReady(true), WAIT_MS)
    return () => clearTimeout(id)
  }, [])
  return ready ? undefined : false
}
