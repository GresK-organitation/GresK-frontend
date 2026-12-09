"use client"

import { useCallback, useEffect, useState } from "react"
import { CalendarClock, RotateCcw } from "lucide-react"
import { getMyMusicDna, DIMENSION_ORDER, toRadarPoints, type UserMusicDnaResponse } from "@/lib/api/music-dna"
import { MusicDnaRadarChart } from "@/components/profile/music-dna-radar-chart"
import { MusicDnaEmptyState, MusicDnaInsufficientState } from "@/components/profile/music-dna-empty-state"
import { MusicDnaShareButton } from "@/components/profile/music-dna-share-button"
import { MusicDnaHistory } from "@/components/profile/music-dna-history"

export function MusicDnaTab() {
  const [dna, setDna] = useState<UserMusicDnaResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [empty, setEmpty] = useState(false)
  const [error, setError] = useState(false)

  const load = useCallback(() => {
    let cancelled = false
    setLoading(true)
    setError(false)
    setEmpty(false)
    getMyMusicDna()
      .then((res) => {
        if (cancelled) return
        if (res === null) setEmpty(true)
        else setDna(res)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => load(), [load])

  if (loading) return <MusicDnaSkeleton />
  if (error) return <MusicDnaError onRetry={load} />
  if (empty || !dna) return <MusicDnaEmptyState />
  if (dna.dataSufficiency === "INSUFFICIENT") return <MusicDnaInsufficientState dna={dna} />

  const updatedAt = new Date(dna.calculatedAt).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  return (
    <div>
      <div className="mb-6 flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-black/50">
        <CalendarClock className="h-3.5 w-3.5" />
        Última actualización: {updatedAt}
      </div>

      <MusicDnaRadarChart primary={toRadarPoints(dna)} />

      <div className="mt-10 space-y-3">
        {DIMENSION_ORDER.map(({ key, axisLabel }) => (
          <DimensionRow key={key} axisLabel={axisLabel} tierLabel={dna[key].label} score={dna[key].score} />
        ))}
      </div>

      <div className="mt-8 border border-black bg-black p-6 text-center">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/50">Tu perfil en una frase</p>
        <p className="mt-2 font-sans text-xl font-black uppercase text-white">{dna.summaryPhrase}</p>
      </div>

      <div className="mt-6 flex justify-center">
        <MusicDnaShareButton />
      </div>

      <MusicDnaHistory />
    </div>
  )
}

function DimensionRow({ axisLabel, tierLabel, score }: { axisLabel: string; tierLabel: string; score: number }) {
  const [animatedPct, setAnimatedPct] = useState(0)
  const targetPct = (score / 10) * 100

  useEffect(() => {
    const t = setTimeout(() => setAnimatedPct(targetPct), 120)
    return () => clearTimeout(t)
  }, [targetPct])

  return (
    <div className="border border-black bg-white p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">{axisLabel}</p>
          <p className="font-sans text-sm font-black uppercase text-black">{tierLabel}</p>
        </div>
        <p className="font-mono text-xl font-black text-black">{score.toFixed(1)}</p>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden border border-black bg-white">
        <div
          className="h-full bg-black transition-all duration-700 ease-out"
          style={{ width: `${animatedPct}%` }}
        />
      </div>
    </div>
  )
}

function MusicDnaSkeleton() {
  return (
    <div className="flex flex-col items-center py-8">
      <div
        className="h-64 w-64 animate-pulse bg-black/10"
        style={{ clipPath: "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)" }}
      />
      <div className="mt-8 w-full space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-16 w-full animate-pulse border border-black/15 bg-black/5" />
        ))}
      </div>
    </div>
  )
}

function MusicDnaError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center border border-black bg-white px-6 py-16 text-center">
      <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]">No se ha podido cargar tu ADN musical.</p>
      <button
        onClick={onRetry}
        className="mt-4 flex items-center gap-1.5 border-2 border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
      >
        <RotateCcw className="h-3.5 w-3.5" /> Reintentar
      </button>
    </div>
  )
}
