"use client"

import { useEffect } from "react"
import type { ErrorPageProps } from "@/components/ui/page-states"
import { reportError } from "@/lib/monitoring/report"
import "./globals.css"

/** Último recurso: ha fallado el propio layout, así que aquí no hay fuentes, sesión ni menús. */
export default function GlobalError({ error, retry }: ErrorPageProps) {
  useEffect(() => void reportError(error, window.location.pathname), [error])
  return (
    <html lang="es">
      <body className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#F4F1EA] px-4 text-center text-black">
        <title>Algo ha fallado · GresK</title>
        <h1 className="text-4xl font-black">Algo ha fallado</h1>
        <p>GresK no ha podido arrancar. Inténtalo de nuevo.</p>
        <button type="button" onClick={retry} className="bg-black px-6 py-3 font-bold text-white">
          Reintentar
        </button>
      </body>
    </html>
  )
}
