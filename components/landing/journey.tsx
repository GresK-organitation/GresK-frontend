"use client"

import { useRef, useState } from "react"
import type { LandingContent } from "./content/es"

// Recorrido por pestañas de la landing: lo usan la app (fan-journey.tsx) y el panel (show-journey.tsx).
// Cada paso puede tener varias pantallas; «Siguiente» las recorre todas y el último paso es la lista de lo demás.

export type JourneyScreen = { label: string; caption: string; path: string }
export type JourneyStep<S extends JourneyScreen> = { name: string; kicker: string; title: string; screens: S[] }

interface JourneyProps<S extends JourneyScreen> {
  /** Distingue las pestañas de cada recorrido en la misma página. */
  id: string
  t: LandingContent["journey"]
  label: string
  steps: JourneyStep<S>[]
  more: { title: string; body: string; path: string; items: { tag: string; body: string }[]; note?: string }
  renderScreen: (screen: S) => React.ReactNode
  /** Pinta los tres botones de una ventana junto a la ruta. */
  browser?: boolean
}

const NAV_BTN =
  "inline-flex min-h-11 items-center border border-black px-4 font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-35"

export function Journey<S extends JourneyScreen>({ id, t, label, steps, more, renderScreen, browser = false }: JourneyProps<S>) {
  const [frame, setFrame] = useState(0)
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([])

  const frames = steps.flatMap((s, step) => s.screens.map((screen, index) => ({ step, index, screen })))
  const lastStep = steps.length
  const lastFrame = frames.length
  const current = frames[frame] // undefined en el último paso
  const active = current?.step ?? lastStep
  const step = steps[active]
  const names = [...steps.map((s) => s.name), t.more]
  const firstFrame = (i: number) => (i === lastStep ? lastFrame : frames.findIndex((f) => f.step === i))

  const goStep = (i: number, focus = false) => {
    const next = Math.max(0, Math.min(lastStep, i))
    setFrame(firstFrame(next))
    if (focus) tabsRef.current[next]?.focus()
  }

  const onTabKey = (e: React.KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: lastStep }
    if (e.key in keys) {
      e.preventDefault()
      goStep(keys[e.key], true)
    }
  }

  return (
    <div className="mt-12">
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onTabKey}
        className="grid grid-cols-2 gap-px border border-black bg-black md:flex"
      >
        {names.map((name, i) => {
          const sel = i === active
          return (
            <button
              key={name}
              ref={(el) => { tabsRef.current[i] = el }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={sel}
              aria-controls={`${id}-panel`}
              tabIndex={sel ? 0 : -1}
              onClick={() => goStep(i)}
              className={`flex min-h-14 flex-col items-start justify-center px-3 py-2 text-left transition-colors md:flex-1 ${
                i === lastStep && lastStep % 2 === 0 ? "col-span-2" : ""
              } ${sel ? "bg-black text-white" : i < active ? "bg-[#F4F1EA] text-black hover:bg-white" : "bg-white text-black hover:bg-[#F4F1EA]"}`}
            >
              <span className={`font-mono text-[11px] tracking-[0.12em] ${sel ? "text-[#FF3B00]" : "text-black/65"}`}>
                {i === lastStep ? "+" : String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-sm font-bold lg:text-base">{name}</span>
            </button>
          )
        })}
      </div>

      {/* Barra de progreso: avanza con cada pantalla */}
      <div className="mt-3 h-1.5 border border-black bg-white" aria-hidden="true">
        <div className="h-full bg-black transition-[width] duration-500 ease-out" style={{ width: `${((frame + 1) / (lastFrame + 1)) * 100}%` }} />
      </div>

      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${active}`} className="mt-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-12">
          <div className="min-w-0 max-w-[640px]" aria-live="polite">
            <p className="font-mono text-xs uppercase tracking-[0.12em]">
              {step?.kicker ?? t.also}
              {current && step.screens.length > 1 && ` · ${current.screen.label} (${current.index + 1} ${t.of} ${step.screens.length})`}
            </p>
            <h3 className="mt-2.5 text-[28px]! font-black! tracking-[-0.03em]! md:text-[32px]!">{step?.title ?? more.title}</h3>
            <p className="mt-3 text-[17px] leading-normal text-black/70">{current?.screen.caption ?? more.body}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={() => setFrame(frame - 1)} disabled={frame === 0} className={`${NAV_BTN} bg-white text-black hover:bg-[#F4F1EA]`}>
              ← {t.previous}
            </button>
            <button
              type="button"
              onClick={() => setFrame(frame + 1)}
              disabled={frame === lastFrame}
              className={`${NAV_BTN} bg-black text-white hover:bg-neutral-800`}
            >
              {t.next} →
            </button>
          </div>
        </div>

        {/* Pantallas del paso (listado, crear, detalle) */}
        {step?.screens.length > 1 && (
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={`${t.screensOf} ${step.name}`}>
            {step.screens.map((s, i) => (
              <button
                key={s.label}
                type="button"
                aria-pressed={i === current?.index}
                onClick={() => setFrame(firstFrame(active) + i)}
                className={`min-h-10 border border-black px-3 font-mono text-xs uppercase tracking-[0.12em] transition-colors ${
                  i === current?.index ? "bg-black text-white" : "bg-white text-black hover:bg-[#F4F1EA]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        <div className="mt-6 border-2 border-black bg-white shadow-[8px_8px_0_#000] md:shadow-[12px_12px_0_#000]">
          <div className="flex items-center gap-2 border-b-2 border-black px-3.5 py-2.5" aria-hidden="true">
            {browser && [0, 1, 2].map((dot) => <span key={dot} className="mr-0.5 size-2.5 shrink-0 rounded-full border-[1.5px] border-black" />)}
            <span className={`truncate font-mono text-[11px] uppercase tracking-[0.12em] text-black/60 ${browser ? "ml-2" : ""}`}>
              {current?.screen.path ?? more.path}
            </span>
          </div>
          {/* La pantalla activa y, ya cargadas detrás, la anterior y la siguiente: así no parpadea al cambiar. */}
          <div className="relative overflow-hidden bg-[#F4F1EA]">
            {frames.map((f, i) =>
              Math.abs(i - frame) > 1 ? null : (
                <div key={i} aria-hidden={i !== frame} className={i === frame ? "" : "invisible absolute inset-x-0 top-0"}>
                  {renderScreen(f.screen)}
                </div>
              ),
            )}
            {!current && (
              <div className="p-5 md:p-12">
                <ul className="grid gap-px border border-black bg-black sm:grid-cols-2 lg:grid-cols-3">
                  {more.items.map((m) => (
                    <li key={m.tag} className="bg-white p-5 md:p-6">
                      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#c42e00]">{`// ${m.tag}`}</p>
                      <p className="mt-2.5 text-base leading-normal">{m.body}</p>
                    </li>
                  ))}
                </ul>
                {more.note && (
                  <p className="mt-6 text-[15px] leading-normal text-black/70">
                    <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-black">{t.coming} ·</span> {more.note}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
