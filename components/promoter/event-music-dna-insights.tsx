"use client"

import { useEffect, useState } from "react"
import { getEventMusicDnaInsights } from "@/lib/api/musicdna"
import type { EventMusicDnaInsightsResponse, UpperDimensionKey } from "@/lib/api/types/musicdna"
import { EDITORIAL_CARD } from "@/components/ui/editorial"

const AXIS_LABELS: { key: UpperDimensionKey; label: string }[] = [
  { key: "INTENSIDAD", label: "Ritmo de vida" },
  { key: "DIVERSIDAD", label: "Amplitud musical" },
  { key: "CRITICIDAD", label: "Voz propia" },
  { key: "LOCALISMO", label: "Raíces" },
  { key: "ANTIGUEDAD", label: "Trayectoria" },
  { key: "AUTENTICIDAD", label: "Huella real" },
]

/** ADN musical medio de los asistentes a un evento (insights B2B) — solo visible si el evento es tuyo. */
export function EventMusicDnaInsights({ eventId }: { eventId: string }) {
  const [open, setOpen] = useState(true)
  const [loading, setLoading] = useState(true)
  const [insights, setInsights] = useState<EventMusicDnaInsightsResponse | null>(null)

  useEffect(() => {
    let cancelled = false
    getEventMusicDnaInsights(eventId)
      .then((res) => {
        if (!cancelled) setInsights(res)
      })
      .catch(() => {
        if (!cancelled) setInsights(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [eventId])

  if (loading || !insights) return null

  return (
    <section className={`mb-6 p-6 ${EDITORIAL_CARD}`}>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between text-left">
        <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">
          <span className="text-[#c42e00]">{"//"}</span> ADN musical de la audiencia
        </h2>
        <span className="font-mono text-xs font-bold uppercase tracking-widest text-black">{open ? "Ocultar" : "Mostrar"}</span>
      </button>

      {open && (
        <div className="mt-4">
          {!insights.sufficientData ? (
            <p className="border border-dashed border-black/40 px-4 py-3 font-mono text-xs text-black/60">
              Aún no hay datos suficientes de audiencia para este evento (hacen falta más asistentes verificados con ADN musical).
            </p>
          ) : (
            <>
              <p className="mb-4 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                Basado en {insights.sampleSize} asistentes verificados.
              </p>
              <div className="space-y-3">
                {AXIS_LABELS.map(({ key, label }) => {
                  const score = insights.averageScores[key]
                  if (score == null) return null
                  return (
                    <div key={key}>
                      <div className="mb-1 flex items-center justify-between font-mono text-[11px] font-bold">
                        <span className="uppercase tracking-widest text-black/65">{label}</span>
                        <span className="text-black">{score.toFixed(1)}</span>
                      </div>
                      <div className="h-2 w-full border border-black bg-white">
                        <div className="h-full bg-black" style={{ width: `${(score / 10) * 100}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}
