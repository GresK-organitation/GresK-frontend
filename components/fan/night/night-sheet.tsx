"use client"

import { useEffect, useRef } from "react"
import { X } from "lucide-react"
import { NightMarks, nightA11y } from "@/components/fan/night/your-week"
import type { NightSummary } from "@/components/fan/night/use-night-plan"

/**
 * Hoja desde abajo para saltar a otra noche. Se abre al tocar la noche en la cabecera compacta:
 * el gesto empieza arriba, pero se elige con el pulgar.
 */
export function NightSheet({
  nights,
  current,
  onPick,
  onBrowseAll,
  onClose,
}: {
  nights: NightSummary[]
  current: number
  onPick: (offset: number) => void
  onBrowseAll: () => void
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener("keydown", onKey)
      previous?.focus?.({ preventScroll: true })
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="night-sheet-title"
        className="max-h-[85dvh] w-full max-w-xl overflow-y-auto border-t-2 border-black bg-white pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex justify-center pt-2.5" aria-hidden>
          <span className="h-1 w-10 bg-black" />
        </div>
        <div className="flex items-center justify-between border-b-2 border-black py-3 pl-4 pr-2">
          <h2 id="night-sheet-title" className="font-sans text-[22px]! font-black! uppercase leading-none! tracking-tight">
            Ir a una noche
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-11 w-11 items-center justify-center hover:text-[#c42e00]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ul>
          {nights.map((n) => {
            const active = n.offset === current
            const count = n.items.length
            const main = n.highlight ?? (count === 0 ? "Sin planes" : "Noche tranquila")
            const sub = [count ? `${count} ${count === 1 ? "evento" : "eventos"}` : null, active ? "estás aquí" : null]
              .filter(Boolean)
              .join(" · ")
            return (
              <li key={n.offset}>
                <button
                  type="button"
                  onClick={() => onPick(n.offset)}
                  aria-current={active ? "true" : undefined}
                  className={`flex min-h-[58px] w-full items-center gap-3.5 border-b px-4 py-2 text-left ${
                    active ? "border-black bg-black text-white" : "border-black/15 hover:bg-[#F4F1EA]"
                  } ${!active && !n.highlight ? "text-black/60" : ""}`}
                >
                  <span className="sr-only">{nightA11y(n)}</span>
                  <span aria-hidden className="w-12 shrink-0">
                    <span className={`block font-mono text-[10px] font-bold uppercase tracking-widest ${active ? "text-[#FF3B00]" : ""}`}>
                      {n.short}
                    </span>
                    <span className="block font-sans text-xl font-black leading-none">{n.dayNum}</span>
                  </span>
                  <span aria-hidden className="min-w-0 flex-1">
                    <span className={`block truncate text-[15px] ${n.highlight ? "font-bold" : "font-medium"}`}>{main}</span>
                    {sub && (
                      <span
                        className={`mt-0.5 block font-mono text-[10px] font-bold uppercase tracking-widest ${
                          active ? "text-white/70" : "text-black/60"
                        }`}
                      >
                        {sub}
                      </span>
                    )}
                  </span>
                  <NightMarks night={n} inverse={active} />
                </button>
              </li>
            )
          })}
        </ul>

        <button
          type="button"
          onClick={onBrowseAll}
          className="flex min-h-14 w-full items-center justify-center border-t-2 border-black font-mono text-xs font-bold uppercase tracking-widest hover:bg-black hover:text-white"
        >
          [ Ver todo lo que viene -&gt; ]
        </button>
      </div>
    </div>
  )
}
