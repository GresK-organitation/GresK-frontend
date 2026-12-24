"use client"

import { useMemo } from "react"
import { nightIndex } from "@/lib/utils/night"
import type { PosterNight } from "@/lib/profile/poster"

const MONTHS = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"]

/** Noche (06:00–06:00) que empieza en el día `d` del mes `m`: el mediodía siempre cae dentro de ella. */
function nightOfDay(year: number, m: number, d: number): number {
  return nightIndex(new Date(year, m, d, 12).getTime())
}

/**
 * "Tu año en noches": un cuadrado por día, una fila por mes. Negro = saliste esa noche,
 * naranja = esa noche viste a un artista que habías descubierto antes.
 */
export function YearGrid({ nights, year, now }: { nights: PosterNight[]; year: number; now: number }) {
  const byNight = useMemo(() => new Map(nights.map((n) => [n.night, n.discovery])), [nights])
  const today = nightIndex(now)

  const months = useMemo(
    () =>
      MONTHS.map((label, m) => {
        const days = new Date(year, m + 1, 0).getDate()
        return {
          label,
          cells: Array.from({ length: days }, (_, i) => {
            const night = nightOfDay(year, m, i + 1)
            return { night, out: byNight.has(night), discovery: byNight.get(night) === true, future: night > today }
          }),
        }
      }),
    [byNight, today, year],
  )

  const total = months.reduce((s, mo) => s + mo.cells.filter((c) => c.out).length, 0)
  const discoveries = months.reduce((s, mo) => s + mo.cells.filter((c) => c.discovery).length, 0)

  return (
    <div className="border border-black bg-white p-4">
      <div className="mb-3 flex items-end justify-between gap-3">
        <p className="font-sans text-4xl font-black leading-none tracking-tighter text-black">
          {total}
          <span className="ml-2 font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
            {total === 1 ? "noche" : "noches"} en {year}
          </span>
        </p>
        {discoveries > 0 && (
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#c42e00]">
            {discoveries} con descubrimiento
          </p>
        )}
      </div>

      <div
        role="img"
        aria-label={`${total} noches de salida en ${year}, ${discoveries} con un artista descubierto antes`}
        className="space-y-[3px]"
      >
        {months.map((mo) => (
          <div key={mo.label} className="flex items-center gap-2" aria-hidden>
            <span className="w-7 shrink-0 font-mono text-[8px] font-bold uppercase tracking-wider text-black/60">
              {mo.label}
            </span>
            <div className="grid flex-1 grid-cols-[repeat(31,minmax(0,1fr))] gap-[2px]">
              {mo.cells.map((c) => (
                <span
                  key={c.night}
                  className={`aspect-square ${
                    c.discovery
                      ? "bg-[#FF3B00]"
                      : c.out
                        ? "bg-black"
                        : c.future
                          ? "border border-dashed border-black/10"
                          : "bg-black/10"
                  }`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-4 font-mono text-[9px] font-bold uppercase tracking-widest text-black/60">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 bg-black" /> Saliste</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 bg-[#FF3B00]" /> Lo viste antes</span>
      </div>
    </div>
  )
}
