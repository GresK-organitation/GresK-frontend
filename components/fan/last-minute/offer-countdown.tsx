"use client"

import { useEffect, useState } from "react"
import { Timer, AlertTriangle } from "lucide-react"
import type { EventResponse } from "@/lib/api/types/event"

export interface TimeLeft {
  h: number
  m: number
  s: number
  expired: boolean
}

/** Lo que falta para el evento: la oferta caduca cuando empieza. */
export function useCountdown(eventDate: string | undefined): TimeLeft {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    h: 0, m: 0, s: 0, expired: false,
  })

  useEffect(() => {
    if (!eventDate) return
    const tick = () => {
      const diff = +new Date(eventDate) - Date.now()
      if (diff <= 0) { setTimeLeft({ h: 0, m: 0, s: 0, expired: true }); return }
      setTimeLeft({
        h: Math.floor(diff / 3_600_000),
        m: Math.floor((diff % 3_600_000) / 60_000),
        s: Math.floor((diff % 60_000) / 1000),
        expired: false,
      })
    }
    tick()
    const i = setInterval(tick, 1000)
    return () => clearInterval(i)
  }, [eventDate])

  return timeLeft
}

/** Cuenta atrás y plazas que quedan. */
export function OfferCountdown({ event, timeLeft }: { event: EventResponse; timeLeft: TimeLeft }) {
  const soldPct =
    event.totalCapacity && event.availableCapacity != null
      ? ((event.totalCapacity - event.availableCapacity) / event.totalCapacity) * 100
      : 0
  const isCritical = (event.availableCapacity ?? 0) <= 15

  return (
    <div className="mt-6 border-2 border-black bg-white p-5">
      <div className="flex items-center gap-2">
        <Timer className="h-4 w-4 text-[#c42e00]" />
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black">
          {timeLeft.expired ? "// EVENTO COMENZADO" : "// COMIENZA EN"}
        </p>
      </div>
      <div className="mt-3 flex items-end gap-2">
        <TimeBox value={timeLeft.h} label="Horas" />
        <span className="pb-5 font-mono text-3xl font-black text-black/60">:</span>
        <TimeBox value={timeLeft.m} label="Min" />
        <span className="pb-5 font-mono text-3xl font-black text-black/60">:</span>
        <TimeBox value={timeLeft.s} label="Seg" />
      </div>

      {/* Spots progress */}
      {event.totalCapacity != null && event.availableCapacity != null && (
        <div className="mt-5 space-y-1.5">
          <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-widest">
            <span className={isCritical ? "text-[#c42e00]" : "text-black/60"}>
              {isCritical && <AlertTriangle className="mr-1 inline h-3 w-3" />}
              {event.availableCapacity} plazas disponibles
            </span>
            <span className="text-black/60">{Math.round(soldPct)}% vendido</span>
          </div>
          <div className="relative h-2 w-full overflow-hidden border border-black bg-white">
            <div
              className={`absolute inset-y-0 left-0 transition-all ${isCritical ? "bg-[#FF3B00]" : "bg-black"}`}
              style={{ width: `${soldPct}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function TimeBox({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex h-14 w-14 items-center justify-center bg-black font-mono text-2xl font-black tabular-nums text-white">
        {String(value).padStart(2, "0")}
      </div>
      <span className="mt-1 font-mono text-[9px] font-bold uppercase tracking-widest text-black/60">
        {label}
      </span>
    </div>
  )
}
