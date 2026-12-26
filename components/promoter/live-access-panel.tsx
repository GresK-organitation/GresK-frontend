"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { getEventAccessStats } from "@/lib/api/ticket"
import type { EventAccessStats } from "@/lib/api/types/ticket"
import { EDITORIAL_CARD } from "@/components/ui/editorial"

const LABEL = "font-mono text-[11px] font-bold uppercase tracking-widest text-black/65"
const POLL_MS = 5000

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })

/** Sondea el acceso en puerta cada 5 s (en pausa con la pestaña oculta). `refreshKey` fuerza una lectura inmediata. */
function useAccessStats(eventId: string, refreshKey = 0) {
  const [stats, setStats] = useState<EventAccessStats | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (document.hidden) return
      try {
        const s = await getEventAccessStats(eventId)
        if (!cancelled) {
          setStats(s)
          setError(false)
        }
      } catch {
        if (!cancelled) setError(true)
      }
    }
    load()
    const t = setInterval(load, POLL_MS)
    document.addEventListener("visibilitychange", load)
    return () => {
      cancelled = true
      clearInterval(t)
      document.removeEventListener("visibilitychange", load)
    }
  }, [eventId, refreshKey])

  return { stats, error }
}

function Counter({ stats }: { stats: EventAccessStats }) {
  const pct = stats.sold > 0 ? Math.round((stats.scanned / stats.sold) * 100) : 0
  return (
    <div>
      <p className={LABEL}>Dentro / entradas vendidas</p>
      <p className="mt-2 font-sans text-5xl font-black leading-none tracking-tight md:text-6xl">
        {stats.scanned.toLocaleString("es-ES")}
        <span className="text-black/55"> / {stats.sold.toLocaleString("es-ES")}</span>
      </p>
      <div className="mt-3 h-3 w-full border border-black bg-white">
        <div className="h-full bg-black transition-all duration-500" style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <p className="mt-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
        {pct}% ha entrado · faltan {Math.max(0, stats.sold - stats.scanned).toLocaleString("es-ES")}
      </p>
    </div>
  )
}

/** Contador reducido para la pantalla del escáner. */
export function LiveAccessCounter({ eventId, refreshKey }: { eventId: string; refreshKey: number }) {
  const { stats, error } = useAccessStats(eventId, refreshKey)
  if (!stats) {
    return error ? <p className="mb-4 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">[ ! ] No se pudo cargar el aforo en puerta</p> : null
  }
  return (
    <div className={`${EDITORIAL_CARD} mb-4 p-4`}>
      <Counter stats={stats} />
    </div>
  )
}

export function LiveAccessPanel({ eventId }: { eventId: string }) {
  const { stats, error } = useAccessStats(eventId)

  return (
    <div className={`${EDITORIAL_CARD} mb-6 border-2 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest">
          <span className="inline-block h-2.5 w-2.5 animate-pulse bg-[#FF3B00]" />
          {"// En directo · acceso en puerta"}
        </p>
        <Link
          href={`/promoter/scan?eventId=${eventId}`}
          className="border border-black bg-black px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
        >
          Abrir escáner →
        </Link>
      </div>

      {!stats ? (
        <p className="mt-4 font-mono text-xs font-bold uppercase tracking-widest text-black/65">
          {error ? "[ ! ] No se pudo cargar el acceso en puerta. Reintentando…" : "Cargando…"}
        </p>
      ) : (
        <div className="mt-5 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-6">
            <Counter stats={stats} />
            <div>
              <p className={LABEL}>Flujo de entrada · últimas 3 h (cada 15 min)</p>
              <Flow slots={stats.slots} />
            </div>
          </div>
          <div>
            <p className={LABEL}>Últimos escaneos</p>
            {stats.recent.length === 0 ? (
              <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-black/60">Aún no se ha escaneado ninguna entrada.</p>
            ) : (
              <ul className="mt-3 divide-y divide-black/15 border border-black">
                {stats.recent.map((r) => (
                  <li key={r.ticketId} className="flex items-center justify-between px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-widest">
                    <span>{fmtTime(r.at)}</span>
                    <span className="text-black/65">{r.ticketId.slice(0, 8)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      {error && stats && (
        <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">[ ! ] Sin conexión: mostrando la última lectura</p>
      )}
    </div>
  )
}

function Flow({ slots }: { slots: EventAccessStats["slots"] }) {
  const max = Math.max(1, ...slots.map((s) => s.count))
  const peak = slots.reduce((a, b) => (b.count > a.count ? b : a), slots[0])
  return (
    <div className="mt-3">
      <div className="flex h-24 items-end gap-1 border-b border-black">
        {slots.map((s, i) => (
          <div key={s.from} className="flex h-full flex-1 flex-col justify-end" title={`${fmtTime(s.from)} · ${s.count}`}>
            <div
              className={i === slots.length - 1 ? "bg-[#FF3B00]" : "bg-black"}
              style={{ height: `${s.count > 0 ? Math.max(4, (s.count / max) * 100) : 0}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between font-mono text-[11px] uppercase tracking-widest text-black/65">
        <span>{fmtTime(slots[0].from)}</span>
        <span>{peak.count > 0 ? `Pico ${peak.count} · ${fmtTime(peak.from)}` : "Sin escaneos con hora"}</span>
        <span>ahora</span>
      </div>
    </div>
  )
}
