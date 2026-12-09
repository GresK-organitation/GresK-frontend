"use client"

import { LEVELS, type DepthLevel } from "@/lib/discovery/depth"

/** Eje vertical de profundidad: nodo naranja = dónde estás, relleno = ya pasado, discontinuo = por llegar. */
export function DepthRail({ level, onGo }: { level: DepthLevel; onGo: (level: DepthLevel) => void }) {
  return (
    <nav aria-label="Profundidad" className="sticky top-24 flex w-7 shrink-0 flex-col items-center self-start">
      {LEVELS.map((l, i) => {
        const active = l.level === level
        const passed = l.level < level
        return (
          <div key={l.level} className="flex flex-col items-center">
            <button
              type="button"
              disabled={l.level > level}
              onClick={() => onGo(l.level)}
              aria-label={`Nivel ${l.level}: ${l.name}`}
              aria-current={active ? "step" : undefined}
              className={`flex items-center justify-center border-2 font-mono text-[11px] font-black transition-all duration-500 ${
                active ? "h-7 w-7 border-[#FF3B00] bg-[#FF3B00] text-black" : "h-5 w-5"
              }`}
              style={
                active
                  ? undefined
                  : {
                      borderColor: "var(--d-fg)",
                      background: passed ? "var(--d-fg)" : "transparent",
                      color: passed ? "var(--d-bg)" : "var(--d-fg)",
                      borderStyle: l.level > level ? "dashed" : "solid",
                    }
              }
            >
              {l.level}
            </button>
            {i < LEVELS.length - 1 && (
              <span
                aria-hidden
                className="h-14 w-0.5"
                style={{
                  background:
                    l.level < level
                      ? "var(--d-fg)"
                      : "repeating-linear-gradient(var(--d-fg) 0 4px, transparent 4px 8px)",
                }}
              />
            )}
          </div>
        )
      })}
    </nav>
  )
}
