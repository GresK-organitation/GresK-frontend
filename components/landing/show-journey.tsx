"use client"

import Image from "next/image"
import type { LandingContent } from "./content/es"
import { Journey, type JourneyScreen } from "./journey"

// Recorrido de un show por el panel, con una captura cada vez (public/landing/).

type Screen = JourneyScreen & { src: string; alt: string }

/** Ruta y captura de cada pantalla, en el orden de `show.steps` (content/es.ts). */
const SHOTS = [
  [
    { path: "gresk.app/promoter/contracts", src: "/landing/contratos.webp" },
    { path: "gresk.app/promoter/contracts/new", src: "/landing/contrato-nuevo.webp" },
    { path: "gresk.app/promoter/contracts/…", src: "/landing/contrato-pagos.webp" },
  ],
  [
    { path: "gresk.app/promoter/riders", src: "/landing/riders.webp" },
    { path: "gresk.app/promoter/riders/new", src: "/landing/rider-nuevo.webp" },
    { path: "gresk.app/promoter/riders/…/edit", src: "/landing/rider.webp" },
  ],
  [
    { path: "gresk.app/promoter/shows/…", src: "/landing/produccion.webp" },
  ],
  [
    { path: "gresk.app/promoter/finance/settlements/…", src: "/landing/liquidacion.webp" },
  ],
]

export function ShowJourney({ t, nav }: { t: LandingContent["show"]; nav: LandingContent["journey"] }) {
  const steps = t.steps.map((step, i) => ({
    ...step,
    screens: step.screens.map((screen, j): Screen => ({ ...screen, ...SHOTS[i][j] })),
  }))

  return (
    <Journey
      id="show"
      t={nav}
      label={t.tabs}
      steps={steps}
      browser
      more={{ ...t.more, path: "gresk.app/promoter" }}
      renderScreen={(screen) => (
        <div className="relative aspect-[16/10]">
          <Image src={screen.src} alt={screen.alt} fill sizes="(max-width: 1200px) 100vw, 1152px" className="object-cover object-top" />
        </div>
      )}
    />
  )
}
