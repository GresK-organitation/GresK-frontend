"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import type { CashFlowEntry } from "@/lib/promoter/finance-overview"
import { EDITORIAL_CARD, EmptyBlock, editorialTabClass } from "@/components/ui/editorial"

const HORIZONS = [30, 60, 90] as const
const DAY = 86_400_000

function money(n: number) {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n)
}

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" }).toUpperCase()
}

export function CashFlowCalendar({ entries }: { entries: CashFlowEntry[] }) {
  const [horizon, setHorizon] = useState<(typeof HORIZONS)[number]>(30)
  const [now] = useState(() => Date.now())

  const { overdue, upcoming, weeks, totalIn, totalOut, maxBar } = useMemo(() => {
    const limit = now + horizon * DAY
    const overdue = entries.filter((e) => e.overdue)
    const upcoming = entries.filter((e) => !e.overdue && +new Date(e.date) <= limit)

    const weekCount = Math.ceil(horizon / 7)
    const weeks = Array.from({ length: weekCount }, (_, i) => ({
      start: now + i * 7 * DAY,
      inflow: 0,
      outflow: 0,
    }))
    for (const e of upcoming) {
      const idx = Math.min(weekCount - 1, Math.max(0, Math.floor((+new Date(e.date) - now) / (7 * DAY))))
      if (e.direction === "in") weeks[idx].inflow += e.amount
      else weeks[idx].outflow += e.amount
    }
    const all = [...overdue, ...upcoming]
    return {
      overdue,
      upcoming,
      weeks,
      totalIn: all.filter((e) => e.direction === "in").reduce((a, e) => a + e.amount, 0),
      totalOut: all.filter((e) => e.direction === "out").reduce((a, e) => a + e.amount, 0),
      maxBar: Math.max(1, ...weeks.map((w) => Math.max(w.inflow, w.outflow))),
    }
  }, [entries, horizon, now])

  const net = totalIn - totalOut

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Horizonte:</span>
        {HORIZONS.map((h) => (
          <button key={h} onClick={() => setHorizon(h)} className={editorialTabClass(horizon === h)}>
            {h} días
          </button>
        ))}
      </div>

      {overdue.length + upcoming.length === 0 ? (
        <EmptyBlock
          title="Sin cobros ni pagos previstos"
          description="Aparecerán aquí las facturas, plazos de contrato y pagos con vencimiento en este periodo."
        />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <div className={`p-5 ${EDITORIAL_CARD}`}>
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Entra</p>
              <p className="mt-2 font-sans text-3xl font-black text-black">{money(totalIn)}</p>
            </div>
            <div className={`p-5 ${EDITORIAL_CARD}`}>
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Sale</p>
              <p className="mt-2 font-sans text-3xl font-black text-black">{money(totalOut)}</p>
            </div>
            <div className={`p-5 ${EDITORIAL_CARD}`}>
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Saldo previsto</p>
              <p className={`mt-2 font-sans text-3xl font-black ${net < 0 ? "text-[#c42e00]" : "text-black"}`}>{money(net)}</p>
            </div>
          </div>

          {/* Barras semanales: negro = entra, borde = sale */}
          <div className={`mb-6 p-5 ${EDITORIAL_CARD}`}>
            <div className="mb-3 flex items-center gap-4 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              <span className="flex items-center gap-1.5"><i className="inline-block h-2 w-4 bg-black" />Cobros</span>
              <span className="flex items-center gap-1.5"><i className="inline-block h-2 w-4 border border-black bg-white" />Pagos</span>
            </div>
            <div className="flex items-end gap-1.5 overflow-x-auto" style={{ height: 120 }}>
              {weeks.map((w, i) => (
                <div key={i} className="flex min-w-[28px] flex-1 flex-col items-center gap-1">
                  <div className="flex h-24 w-full items-end justify-center gap-0.5">
                    <div
                      className="w-1/2 bg-black"
                      style={{ height: `${(w.inflow / maxBar) * 100}%` }}
                      title={`Cobros: ${money(w.inflow)}`}
                    />
                    <div
                      className="w-1/2 border border-black bg-white"
                      style={{ height: `${(w.outflow / maxBar) * 100}%` }}
                      title={`Pagos: ${money(w.outflow)}`}
                    />
                  </div>
                  <span className="font-mono text-[9px] uppercase text-black/65">{shortDate(new Date(w.start).toISOString())}</span>
                </div>
              ))}
            </div>
          </div>

          <ul className={`divide-y divide-black/10 ${EDITORIAL_CARD}`}>
            {[...overdue, ...upcoming].map((e) => (
              <li key={e.id}>
                <Link href={e.href} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-black hover:text-white">
                  <span className="flex min-w-0 items-center gap-3">
                    <span className={`w-16 shrink-0 font-mono text-[11px] font-bold uppercase tracking-widest ${e.overdue ? "text-[#c42e00]" : ""}`}>
                      {e.overdue ? "VENCIDO" : shortDate(e.date)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-sans text-sm font-black uppercase tracking-tight">{e.label}</span>
                      <span className="block truncate font-mono text-[11px] uppercase tracking-widest opacity-60">{e.detail}</span>
                    </span>
                  </span>
                  <span className="font-mono text-sm font-bold">
                    {e.direction === "in" ? "+" : "−"}
                    {money(e.amount)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-black/65">
            {"// Incluye facturas emitidas, facturas de proveedor sin pagar y plazos pendientes de contratos firmados. Lo vencido se muestra siempre."}
          </p>
        </>
      )}
    </div>
  )
}
