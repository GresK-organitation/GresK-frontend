"use client"

import { useEffect, useState } from "react"
import { getMyMusicDna, getUserMusicDna, DIMENSION_ORDER, toRadarPoints, type UserMusicDnaResponse } from "@/lib/api/music-dna"
import { MusicDnaRadarChart } from "@/components/profile/music-dna-radar-chart"

interface MusicDnaComparisonProps {
  otherUserId: string
  otherUserName: string
}

export function MusicDnaComparison({ otherUserId, otherUserName }: MusicDnaComparisonProps) {
  const [myDna, setMyDna] = useState<UserMusicDnaResponse | null>(null)
  const [otherDna, setOtherDna] = useState<UserMusicDnaResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(false)
    Promise.all([getMyMusicDna(), getUserMusicDna(otherUserId)])
      .then(([mine, other]) => {
        if (cancelled) return
        setMyDna(mine)
        setOtherDna(other)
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
  }, [otherUserId])

  if (loading) {
    return <div className="mx-auto h-64 w-64 animate-pulse border border-black/15 bg-black/5" />
  }

  if (error) {
    return <p className="border border-black bg-white py-8 text-center font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]">No se ha podido cargar la comparación.</p>
  }

  // Caso borde: no se puede comparar si a alguno le falta el ADN, pero se muestra
  // el radar simple del que sí tiene datos en vez de ocultar la sección entera.
  if (!myDna || !otherDna) {
    const available = myDna ?? otherDna
    const notice = !myDna
      ? "Todavía no tienes tu ADN musical calculado, así que no podemos comparar."
      : `${otherUserName} todavía no tiene ADN musical calculado.`

    return (
      <div>
        <p className="mb-6 border border-black bg-white px-4 py-3 font-mono text-xs text-black/60">
          {notice}
        </p>
        {available && <MusicDnaRadarChart primary={toRadarPoints(available)} />}
      </div>
    )
  }

  const common = DIMENSION_ORDER.filter(({ key }) => myDna[key].label === otherDna[key].label)
  const different = DIMENSION_ORDER.filter(({ key }) => myDna[key].label !== otherDna[key].label)

  return (
    <div>
      <MusicDnaRadarChart primary={toRadarPoints(myDna)} secondary={toRadarPoints(otherDna)} secondaryName={otherUserName} />

      {common.length > 0 && (
        <div className="mt-8">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">En común</p>
          <ul className="mt-2 space-y-2">
            {common.map(({ key, axisLabel }) => (
              <li key={key} className="border border-black bg-white p-3 font-mono text-xs text-black">
                <span className="font-bold">{axisLabel}:</span> ambos sois &ldquo;{myDna[key].label}&rdquo;
              </li>
            ))}
          </ul>
        </div>
      )}

      {different.length > 0 && (
        <div className="mt-6">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">Diferencias</p>
          <ul className="mt-2 space-y-2">
            {different.map(({ key, axisLabel }) => (
              <li key={key} className="border border-black bg-white p-3 font-mono text-xs text-black">
                <span className="font-bold">{axisLabel}:</span> tú &ldquo;{myDna[key].label}&rdquo; · {otherUserName} &ldquo;{otherDna[key].label}&rdquo;
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
