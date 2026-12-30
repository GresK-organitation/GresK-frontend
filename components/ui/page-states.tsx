"use client"

import { useEffect } from "react"
import Link from "next/link"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EditorialPageTitle } from "@/components/ui/editorial"
import { reportError } from "@/lib/monitoring/report"

interface Exit {
  label: string
  href: string
}

/** Lo que reciben los `error.tsx` de Next. */
export interface ErrorPageProps {
  error: Error & { digest?: string }
  retry: () => void
}

/** Una pantalla que ha fallado: qué ha pasado, cómo reintentar y cómo salir. */
export function PageError({ error, retry, exit }: ErrorPageProps & { exit: Exit }) {
  useEffect(() => void reportError(error, window.location.pathname), [error])
  return (
    <div role="alert">
      <EditorialPageTitle
        eyebrow="Error"
        title="Algo ha fallado"
        brand={false}
        description="No hemos podido enseñar esta pantalla. Inténtalo de nuevo; si sigue igual, vuelve en unos minutos."
      />
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={retry} className={EDITORIAL_BTN_INVERSE}>Reintentar</button>
        <Link href={exit.href} className={EDITORIAL_BTN}>{exit.label}</Link>
      </div>
      {error.digest && <p className="mt-6 font-mono text-xs text-black/65">Código del error: {error.digest}</p>}
    </div>
  )
}

/** Una dirección que no lleva a ningún sitio. */
export function PageNotFound({ exit }: { exit: Exit }) {
  return (
    <>
      <EditorialPageTitle
        eyebrow="404"
        title="Esta página no existe"
        brand={false}
        description="Puede que el enlace esté mal escrito o que se haya retirado."
      />
      <Link href={exit.href} className={EDITORIAL_BTN_INVERSE}>{exit.label}</Link>
    </>
  )
}
