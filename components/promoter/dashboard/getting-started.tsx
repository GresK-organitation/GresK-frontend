"use client"

import Link from "next/link"
import { SHOW_DRAFT_STORAGE_KEY } from "@/lib/api/show"
import { EDITORIAL_BTN_INVERSE, EDITORIAL_CARD } from "@/components/ui/editorial"

export interface StartStep {
  key: string
  title: string
  description: string
  href: string
  cta: string
  done: boolean
}

/**
 * Primeros pasos para una cuenta nueva: qué hacer y en qué orden, con progreso. Se oculta solo al completarlos
 * (o cuando la promotora lo cierra). Si algún dato no se pudo cargar, no se pinta nada antes que mostrar pasos falsos.
 */
export function GettingStarted({
  steps,
  onDismiss,
}: {
  steps: StartStep[]
  onDismiss: () => void
}) {
  const doneCount = steps.filter((s) => s.done).length
  const next = steps.find((s) => !s.done)

  return (
    <section aria-label="Primeros pasos" className={`mb-10 ${EDITORIAL_CARD}`}>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-black px-5 py-4 md:px-6">
        <div>
          <h2 className="text-xl font-extrabold text-black">Primeros pasos</h2>
          <p className="mt-0.5 text-sm text-black/70">
            {doneCount} de {steps.length} hechos. Con esto GresK ya trabaja por ti.
          </p>
        </div>
        <button onClick={onDismiss} className="text-sm font-semibold text-black/65 underline underline-offset-4 hover:text-black">
          Ocultar
        </button>
      </div>

      <div className="h-1.5 w-full bg-black/10" aria-hidden>
        <div className="h-full bg-black transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
      </div>

      <ol className="divide-y divide-black/15">
        {steps.map((s, i) => {
          const isNext = next?.key === s.key
          return (
            <li key={s.key} className={`flex flex-wrap items-center gap-4 px-5 py-4 md:px-6 ${s.done ? "" : isNext ? "bg-[#F4F1EA]" : ""}`}>
              <span
                aria-hidden
                className={`flex h-7 w-7 shrink-0 items-center justify-center border-2 border-black font-mono text-xs font-bold ${
                  s.done ? "bg-black text-white" : "bg-white text-black"
                }`}
              >
                {s.done ? "✓" : i + 1}
              </span>
              <div className="min-w-0 flex-1 basis-56">
                <p className={`text-sm font-bold ${s.done ? "text-black/55 line-through" : "text-black"}`}>{s.title}</p>
                <p className="text-sm text-black/65">{s.description}</p>
              </div>
              {!s.done && (
                <Link
                  href={s.href}
                  onClick={() => {
                    if (s.key !== "show") return
                    try { localStorage.removeItem(SHOW_DRAFT_STORAGE_KEY) } catch { /* localStorage no disponible */ }
                  }}
                  className={isNext ? EDITORIAL_BTN_INVERSE : "text-sm font-semibold underline underline-offset-4 hover:text-black/70"}
                >
                  {s.cta}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/** Pasos para una cuenta nueva, o `null` si falta algún dato por cargar: serían pasos falsos. */
export function buildStartSteps({ gmailConnected, artistCount, contractCount, showCount }: {
  gmailConnected: boolean | null
  artistCount: number | null
  contractCount: number | null
  showCount: number | null
}): StartStep[] | null {
  if (gmailConnected === null || artistCount === null || contractCount === null || showCount === null) return null
  return [
    { key: "gmail", title: "Conecta tu Gmail", description: "Los emails de artistas y proveedores se clasifican y se asignan a cada producción solos.", href: "/promoter/emails/settings", cta: "Conectar Gmail", done: gmailConnected },
    { key: "artist", title: "Añade tu primer artista", description: "Con su ficha podrás reservar fechas, firmar contratos y montar el cartel.", href: "/promoter/artists/new", cta: "Añadir artista", done: artistCount > 0 },
    { key: "show", title: "Crea tu primera producción", description: "Nombre, fecha y recinto bastan para empezar; el resto se completa después.", href: "/promoter/new-event?new=1", cta: "Crear producción", done: showCount > 0 },
    { key: "contract", title: "Crea un contrato", description: "Vincúlalo a una producción y los pagos y avisos se organizan solos.", href: "/promoter/contracts/new", cta: "Crear contrato", done: contractCount > 0 },
  ]
}
