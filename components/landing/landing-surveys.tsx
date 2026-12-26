"use client"

import { useRef, useSyncExternalStore } from "react"
import { FanSurvey } from "./fan-survey"
import { PromoterSurvey } from "./promoter-survey"

// Las dos encuestas, en pestañas. La elegida va en la dirección, para poder enlazar cada una:
// #opinion-publico y #opinion-promotora. Un enlace con ?ref= y sin ancla es de una promotora.

const SURVEYS = [
  { hash: "#opinion-publico", name: "Voy a conciertos", detail: "6 preguntas · 2 min" },
  { hash: "#opinion-promotora", name: "Soy promotora", detail: "7 preguntas · 5 min" },
]

const subscribe = (notify: () => void) => {
  window.addEventListener("hashchange", notify)
  return () => window.removeEventListener("hashchange", notify)
}

function selectedSurvey(): number {
  const linked = SURVEYS.findIndex((s) => s.hash === window.location.hash)
  if (linked >= 0) return linked
  return new URLSearchParams(window.location.search).has("ref") ? 1 : 0
}

export function LandingSurveys({ callUrl }: { callUrl: string | null }) {
  const selected = useSyncExternalStore(subscribe, selectedSurvey, () => 0)
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([])

  const choose = (i: number) => {
    // `replaceState` no mueve la página ni avisa: se avisa a mano.
    window.history.replaceState(window.history.state, "", SURVEYS[i].hash)
    window.dispatchEvent(new Event("hashchange"))
  }

  const onTabKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
    e.preventDefault()
    const other = 1 - selected
    choose(other)
    tabsRef.current[other]?.focus()
  }

  return (
    <>
      <div role="tablist" aria-label="Elige tu encuesta" onKeyDown={onTabKey} className="mt-8 grid gap-px border border-black bg-black sm:grid-cols-2">
        {SURVEYS.map((s, i) => (
          <button
            key={s.hash}
            ref={(el) => { tabsRef.current[i] = el }}
            type="button"
            role="tab"
            id={s.hash.slice(1)}
            aria-selected={i === selected}
            aria-controls={`${s.hash.slice(1)}-panel`}
            tabIndex={i === selected ? 0 : -1}
            onClick={() => choose(i)}
            className={`flex min-h-14 scroll-mt-28 flex-col items-start justify-center px-4 py-3 text-left transition-colors ${
              i === selected ? "bg-black text-white" : "bg-white text-black hover:bg-[#F4F1EA]"
            }`}
          >
            <span className="text-lg font-black">{s.name}</span>
            <span className={`font-mono text-[11px] uppercase tracking-[0.12em] ${i === selected ? "text-[#FF3B00]" : "text-black/65"}`}>{s.detail}</span>
          </button>
        ))}
      </div>
      {/* Las dos siguen montadas: cambiar de pestaña no borra lo escrito. */}
      <div id="opinion-publico-panel" role="tabpanel" aria-labelledby="opinion-publico" hidden={selected !== 0}>
        <FanSurvey />
      </div>
      <div id="opinion-promotora-panel" role="tabpanel" aria-labelledby="opinion-promotora" hidden={selected !== 1}>
        <PromoterSurvey callUrl={callUrl} />
      </div>
    </>
  )
}
