"use client"

import type { LandingContent } from "./content/es"
import { Journey, type JourneyScreen } from "./journey"
import { Phone, type Shot } from "./pieces"

// Recorrido por la app de fans: antes, durante y después del concierto. Las capturas son de la demo, a 390 × 780 (public/landing/).

type Screen = JourneyScreen & { points: string[]; shots: Shot[] }

/** Las dos capturas de cada paso, en el orden de `app.steps` (content/es.ts). */
const SHOTS = [
  ["/landing/app-explora.webp", "/landing/app-explora-semana.webp"],
  ["/landing/app-inicio.webp", "/landing/app-inicio-creador.webp"],
  ["/landing/app-noche.webp", "/landing/app-noche-linea.webp"],
  ["/landing/app-concierto.webp", "/landing/app-entrada.webp"],
  ["/landing/app-resenas.webp", "/landing/app-resenas-gente.webp"],
  ["/landing/app-perfil.webp", "/landing/app-pasaporte.webp"],
]

export function FanJourney({ t, nav }: { t: LandingContent["app"]; nav: LandingContent["journey"] }) {
  const steps = t.steps.map((step, i) => ({
    ...step,
    screens: step.screens.map(({ alts, ...screen }): Screen => ({
      ...screen,
      path: `App · ${step.name}`,
      shots: SHOTS[i].map((src, shot) => ({ src, alt: alts[shot] })),
    })),
  }))

  return (
    <Journey
      id="app"
      t={nav}
      label={t.tabs}
      steps={steps}
      more={{ ...t.more, path: "App" }}
      renderScreen={(screen) => (
        <div className="grid items-center gap-8 p-5 md:grid-cols-[1fr_auto] md:gap-12 md:p-12">
          <ul className="order-2 border-b border-black/25 md:order-1">
            {screen.points.map((point) => (
              <li key={point} className="border-t border-black/25 py-4 text-base leading-normal lg:text-lg">{point}</li>
            ))}
          </ul>
          <div className="order-1 mx-auto grid w-full max-w-[540px] grid-cols-2 gap-3 sm:gap-6 md:order-2 md:w-[400px] lg:w-[540px]">
            {screen.shots.map((shot) => <Phone key={shot.src} {...shot} />)}
          </div>
        </div>
      )}
    />
  )
}
