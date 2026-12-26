"use client"

import { useEffect } from "react"

/** Registra public/sw.js, que enseña una pantalla propia cuando no hay conexión. En desarrollo estorbaría. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {})
  }, [])
  return null
}
