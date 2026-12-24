"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp, TrendingUp, TrendingDown, Minus } from "lucide-react"
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts"
import { getMyMusicDnaHistory, DIMENSION_ORDER } from "@/lib/api/musicdna"
import type { UserMusicDnaResponse } from "@/lib/api/types/musicdna"

const averageScore = (dna: UserMusicDnaResponse) =>
  DIMENSION_ORDER.reduce((sum, { key }) => sum + dna[key].score, 0) / DIMENSION_ORDER.length

/** Sección colapsable con la evolución temporal del ADN musical (histórico de snapshots). */
export function MusicDnaHistory() {
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [snapshots, setSnapshots] = useState<UserMusicDnaResponse[]>([])

  function handleToggle() {
    setOpen((o) => !o)
    if (!loaded) {
      setLoading(true)
      getMyMusicDnaHistory()
        .then((history) => setSnapshots([...history].reverse())) // cronológico ascendente para el gráfico
        .catch(() => setSnapshots([]))
        .finally(() => {
          setLoading(false)
          setLoaded(true)
        })
    }
  }

  const chartData = snapshots.map((snap) => ({
    date: new Date(snap.calculatedAt).toLocaleDateString("es-ES", { month: "short", year: "2-digit" }),
    score: Number(averageScore(snap).toFixed(1)),
  }))

  const oldest = snapshots[0]
  const latest = snapshots[snapshots.length - 1]

  return (
    <div className="mt-6 border border-black bg-white">
      <button
        onClick={handleToggle}
        className="flex w-full items-center justify-between px-5 py-4 text-left"
      >
        <span className="font-mono text-xs font-bold uppercase tracking-widest text-black">Evolución de tu ADN</span>
        {open ? <ChevronUp className="h-4 w-4 text-black" /> : <ChevronDown className="h-4 w-4 text-black" />}
      </button>

      {open && (
        <div className="border-t border-black px-5 pb-5 pt-4">
          {loading ? (
            <div className="h-32 w-full animate-pulse border border-black/15 bg-black/5" />
          ) : snapshots.length < 2 ? (
            <p className="font-mono text-xs text-black/50">
              Todavía no hay suficiente histórico para ver tu evolución. Vuelve más adelante.
            </p>
          ) : (
            <>
              <div className="h-32 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: -24 }}>
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#000000" }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 10, fill: "#000000" }} axisLine={false} tickLine={false} width={24} />
                    <Tooltip
                      contentStyle={{ fontSize: 12, borderRadius: 0, border: "1px solid #000000" }}
                      formatter={(value) => [Number(value).toFixed(1), "Puntuación media"]}
                    />
                    <Line type="monotone" dataKey="score" stroke="#FF3B00" strokeWidth={2} dot={{ r: 3, fill: "#000000" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {oldest && latest && (
                <div className="mt-4 space-y-2">
                  {DIMENSION_ORDER.map(({ key, axisLabel }) => {
                    const delta = latest[key].score - oldest[key].score
                    const Icon = delta > 0.05 ? TrendingUp : delta < -0.05 ? TrendingDown : Minus
                    return (
                      <div key={key} className="flex items-center justify-between font-mono text-xs">
                        <span className="uppercase text-black/60">{axisLabel}</span>
                        <span className="flex items-center gap-1 font-bold text-black">
                          <Icon className="h-3.5 w-3.5" />
                          {delta > 0 ? "+" : ""}
                          {delta.toFixed(1)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
