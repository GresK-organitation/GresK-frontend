"use client"

import { Fragment, useState } from "react"
import { NowMarker, TimelineRow } from "@/components/fan/night/timeline-row"
import type { NightSummary } from "@/components/fan/night/use-night-plan"

/** Hueco mínimo entre dos eventos para pintar el "sin eventos". */
const GAP_MS = 3 * 60 * 60 * 1000

/** Id del bloque de una noche, para saltar a ella desde la tira de días o la hoja. */
export const nightAnchor = (offset: number) => `noche-${offset}`

/**
 * Mi Noche como línea de tiempo continua: las 7 noches de la semana una detrás de otra, cada
 * evento en su hora, con el marcador "ahora" esta noche y tus entradas como hitos.
 */
export function NightTimeline({
  nights,
  now,
  onBrowseAll,
}: {
  nights: NightSummary[]
  now: number
  onBrowseAll: () => void
}) {
  const [openId, setOpenId] = useState<string | null>(null)

  return (
    <div className="mt-8">
      {nights.map((night) => {
        const list = night.items
        // El marcador "ahora" va antes del primer evento que aún no ha empezado.
        const nowIndex = night.offset === 0 ? list.findIndex((i) => i.start > now) : -2
        return (
          <section
            key={night.offset}
            id={nightAnchor(night.offset)}
            data-night={night.offset}
            aria-label={night.heading}
            className="scroll-mt-16 pb-4"
          >
            <h2 className="mb-1 pl-20 font-mono text-xs! font-bold! uppercase leading-normal! tracking-[0.3em]! text-black/60">
              {"//"} {night.heading}
            </h2>
            <ol className="relative">
              <span aria-hidden className="absolute bottom-0 left-[4.45rem] top-0 w-0.5 bg-black" />
              {list.map((item, i) => {
                const prev = list[i - 1]
                const gap = prev && item.start - prev.start >= GAP_MS
                return (
                  <Fragment key={item.event.id}>
                    {i === nowIndex && <NowMarker now={now} />}
                    {gap && (
                      <li className="relative py-3 pl-20 font-mono text-[10px] font-bold uppercase tracking-widest text-black/55">
                        · · · {Math.round((item.start - prev.start) / 3_600_000)} h sin eventos
                      </li>
                    )}
                    <TimelineRow
                      item={item}
                      now={now}
                      open={openId === item.event.id}
                      onToggle={() => setOpenId((cur) => (cur === item.event.id ? null : item.event.id))}
                    />
                  </Fragment>
                )
              })}
              {nowIndex === -1 && <NowMarker now={now} />}
              {list.length === 0 && (
                <li className="relative py-3 pl-20 font-mono text-[11px] font-bold uppercase tracking-widest text-black/55">
                  {night.offset === 0 ? "Nada más esta noche" : "Sin planes esta noche"}
                </li>
              )}
            </ol>
          </section>
        )
      })}

      <button
        type="button"
        onClick={onBrowseAll}
        className="mt-4 flex min-h-12 w-full items-center justify-center border-2 border-black bg-black font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
      >
        [ VER TODO LO QUE VIENE -&gt; ]
      </button>
    </div>
  )
}
