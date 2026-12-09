"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { EditorialBackLink } from "@/components/ui/editorial"
import {
  RankingHeroCard,
  RANKINGS,
  RANKING_WINDOW_DAYS,
} from "@/components/tendencias/ranking-teaser-card"

const PERIODS = [
  { days: 7, label: "7D" },
  { days: 30, label: "30D" },
  { days: 365, label: "365D" },
]
const MIN_REVIEWS_OPTIONS = [3, 5, 10]

const chipClass = (active: boolean) =>
  `border border-black px-2.5 py-2 font-mono text-xs font-bold uppercase tracking-widest transition-colors ${
    active ? "bg-black text-white" : "bg-white text-black hover:bg-black hover:text-white"
  }`

/**
 * Pantalla de Rankings (destino de "Ver todo" en Inicio): las seis categorías con su
 * top 10. Si llega `?ranking=<id>`, esa categoría va primera y a ancho completo.
 */
export function RankingsView() {
  const params = useSearchParams()
  const selectedId = RANKINGS.find((r) => r.id === params.get("ranking"))?.id ?? null
  const [days, setDays] = useState(RANKING_WINDOW_DAYS)
  const [minReviews, setMinReviews] = useState(3)

  const ordered = selectedId
    ? [...RANKINGS.filter((r) => r.id === selectedId), ...RANKINGS.filter((r) => r.id !== selectedId)]
    : RANKINGS

  return (
    <>
      <div className="mb-4 flex h-11 items-center justify-between gap-3">
        <h1 className="min-w-0 truncate font-sans text-lg! font-black uppercase tracking-tight text-black">
          <span className="text-[#FF3B00]">//</span> RANKINGS
        </h1>
        <EditorialBackLink href="/feed" label="INICIO" className="mb-0" />
      </div>

      <div className="mb-4 flex flex-col gap-3 border-y-2 border-black py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 w-[4.5rem] font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-black/50">
            PERIODO
          </span>
          {PERIODS.map((p) => (
            <button key={p.days} onClick={() => setDays(p.days)} className={chipClass(days === p.days)}>
              [ {p.label} ]
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 w-[4.5rem] font-mono text-[10px] font-bold uppercase leading-tight tracking-[0.2em] text-black/50">
            MÍN. RESEÑAS
          </span>
          {MIN_REVIEWS_OPTIONS.map((n) => (
            <button key={n} onClick={() => setMinReviews(n)} className={chipClass(minReviews === n)}>
              [ {n} ]
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-px border border-black bg-black md:grid-cols-2">
        {ordered.map((r, i) => (
          <div key={r.id} className={selectedId && i === 0 ? "md:col-span-2" : undefined}>
            <RankingHeroCard
              id={r.id}
              label={r.label}
              limit={10}
              days={days}
              minReviews={minReviews}
              fallback={false}
              note={r.id === "artists-top-rated" ? `HISTÓRICO · MÍN. ${minReviews} RESEÑAS` : `ÚLTIMOS ${days} DÍAS`}
            />
          </div>
        ))}
      </div>
    </>
  )
}
