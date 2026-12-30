"use client"

import { useState } from "react"
import Link from "next/link"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, SectionHeading, SkeletonBlock } from "@/components/ui/editorial"
import { YearGrid } from "@/components/fan/profile/poster/year-grid"
import { useNow } from "@/hooks/use-enriched-tickets"
import { usePosterData } from "@/hooks/use-poster-data"

const DAY_MS = 86_400_000

/** Año calendario de un índice de noche (días desde epoch local). */
function yearOfNight(night: number): number {
  return new Date(night * DAY_MS).getUTCFullYear()
}

/**
 * "Tu año en noches" + accesos al diario, para la cabecera de `/my-events`
 * (antes vivían en el perfil, que ahora es solo el cartel).
 */
export function YearInNights({ index = "01" }: { index?: string }) {
  const now = useNow(3_600_000)
  const currentYear = new Date(now).getFullYear()
  const { poster, loading } = usePosterData(true)
  const [picked, setPicked] = useState<number | null>(null)

  const year = picked ?? currentYear
  const minYear = poster.nights.reduce((m, n) => Math.min(m, yearOfNight(n.night)), currentYear)

  return (
    <section className="mb-10">
      <SectionHeading compact index={index} title="Tu año en noches" />

      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPicked(year - 1)}
            disabled={year <= minYear}
            aria-label="Año anterior"
            className={`${EDITORIAL_BTN} !px-3`}
          >
            ‹
          </button>
          <span className="min-w-14 text-center font-mono text-sm font-black text-black">{year}</span>
          <button
            onClick={() => setPicked(year + 1)}
            disabled={year >= currentYear}
            aria-label="Año siguiente"
            className={`${EDITORIAL_BTN} !px-3`}
          >
            ›
          </button>
        </div>
      </div>

      {loading ? <SkeletonBlock className="h-64" /> : <YearGrid nights={poster.nights} year={year} now={now} />}

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/journal/new" className={`${EDITORIAL_BTN_INVERSE} flex-1`}>
          [ + Entrada de diario ]
        </Link>
        <Link href="/journal" className={EDITORIAL_BTN}>
          [ Mi diario ]
        </Link>
      </div>
    </section>
  )
}
