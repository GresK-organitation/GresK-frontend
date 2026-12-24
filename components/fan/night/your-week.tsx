"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { hhmm } from "@/lib/utils/night"
import type { NightSummary, PlanItem, WeekSummary } from "@/components/fan/night/use-night-plan"

/** Marcas de una noche: naranja = tu entrada, negro = oferta, borde = para ti. */
export function NightMarks({ night, inverse }: { night: NightSummary; inverse?: boolean }) {
  const marks: string[] = []
  if (night.tickets.length) marks.push("bg-[#FF3B00]")
  if (night.offers.length) marks.push(inverse ? "bg-white" : "bg-black")
  if (night.forYou.length) marks.push(inverse ? "border-[1.5px] border-white" : "border-[1.5px] border-black")
  return (
    <span aria-hidden className="flex h-2 gap-[3px]">
      {marks.map((m) => (
        <span key={m} className={`h-2 w-2 ${m}`} />
      ))}
    </span>
  )
}

/** Descripción accesible de lo que hay en una noche, para lectores de pantalla. */
export function nightA11y(n: NightSummary): string {
  const parts = [
    `${n.heading}: ${n.items.length} ${n.items.length === 1 ? "evento" : "eventos"}`,
    n.tickets.length ? "tienes entrada" : null,
    n.offers.length ? `${n.offers.length} de última hora` : null,
    n.forYou.length ? `${n.forYou.length} para ti` : null,
  ]
  return parts.filter(Boolean).join(", ")
}

function rowFor(n: NightSummary): { eyebrow: string; item: PlanItem; attention: boolean } | null {
  if (n.kind === "ticket")
    return {
      eyebrow: n.forYou.length ? `Tu entrada + ${n.forYou.length} ${n.forYou.length === 1 ? "plan" : "planes"} para ti` : "Tu entrada",
      item: n.tickets[0],
      attention: false,
    }
  if (n.kind === "offer") return { eyebrow: `Oferta −${n.offers[0].discountPercent}%`, item: n.offers[0], attention: true }
  if (n.kind === "forYou") return { eyebrow: `Para ti · ${n.forYou[0].reason}`, item: n.forYou[0], attention: false }
  return null
}

/**
 * "Tu semana": resumen de las próximas 7 noches. La tira de días también sirve para saltar a esa
 * noche en la línea de tiempo. Desplegada enseña lo más destacado de cada noche con algo para ti.
 */
export function YourWeek({
  nights,
  week,
  current,
  defaultCollapsed,
  onPick,
}: {
  nights: NightSummary[]
  week: WeekSummary
  current: number
  defaultCollapsed?: boolean
  onPick: (offset: number) => void
}) {
  const [collapsed, setCollapsed] = useState(!!defaultCollapsed)
  const rows = nights.flatMap((n) => {
    const r = rowFor(n)
    return r ? [{ n, ...r }] : []
  }).slice(0, 3)

  return (
    <section aria-label="Tu semana" className="mt-6 border border-black bg-white">
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
        className="flex w-full items-start justify-between gap-3 px-3.5 pb-0 pt-3.5 text-left"
      >
        <span className="min-w-0">
          <span className="block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">{"//"} Tu semana</span>
          <span className="mt-2 block font-sans text-[22px] font-black uppercase leading-[0.95] tracking-tight text-black">
            {week.title}
          </span>
          <span className="mt-2 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">{week.detail}</span>
        </span>
        <ChevronDown
          aria-hidden
          className={`mt-1 h-5 w-5 shrink-0 transition-transform ${collapsed ? "" : "rotate-180"}`}
        />
        <span className="sr-only">{collapsed ? "Ver más" : "Ver menos"}</span>
      </button>

      <div role="group" aria-label="Ir a una noche" className="mt-3.5 grid grid-cols-7 border-t border-black">
        {nights.map((n) => {
          const active = n.offset === current
          const empty = n.items.length === 0
          return (
            <button
              key={n.offset}
              type="button"
              onClick={() => onPick(n.offset)}
              aria-current={active ? "true" : undefined}
              className={`flex min-h-[72px] flex-col items-center justify-center gap-1 border-r border-black py-2 last:border-r-0 ${
                active ? "bg-black text-white" : empty ? "text-black/55 hover:bg-[#F4F1EA]" : "text-black hover:bg-[#F4F1EA]"
              }`}
            >
              <span className="sr-only">{nightA11y(n)}</span>
              <span aria-hidden className="font-mono text-[10px] font-bold uppercase tracking-widest">{n.short}</span>
              <span aria-hidden className="font-sans text-xl font-black leading-none">{n.dayNum}</span>
              <NightMarks night={n} inverse={active} />
            </button>
          )
        })}
      </div>

      {!collapsed && (
        <>
          {rows.length > 0 && (
            <ul className="border-t border-black">
              {rows.map(({ n, eyebrow, item, attention }, i) => (
                <li key={n.offset} className={i < rows.length - 1 ? "border-b border-black/15" : ""}>
                  <button
                    type="button"
                    onClick={() => onPick(n.offset)}
                    className="flex w-full items-baseline gap-3 px-3.5 py-3 text-left hover:bg-[#F4F1EA]"
                  >
                    <span className="w-9 shrink-0 font-mono text-[11px] font-bold uppercase tracking-widest">{n.short}</span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block truncate font-mono text-[11px] font-bold uppercase tracking-widest ${
                          attention ? "text-[#c42e00]" : "text-black/60"
                        }`}
                      >
                        {eyebrow}
                      </span>
                      <span className="mt-0.5 block truncate text-[15px] font-bold">
                        {item.event.title} · {hhmm(item.start)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-black bg-[#F4F1EA] px-3.5 py-2.5" aria-hidden>
            <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest">
              <span className="h-2 w-2 bg-[#FF3B00]" />
              Tu entrada
            </span>
            <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest">
              <span className="h-2 w-2 bg-black" />
              Oferta
            </span>
            <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest">
              <span className="h-2 w-2 border-[1.5px] border-black" />
              Para ti
            </span>
          </div>
        </>
      )}
    </section>
  )
}
