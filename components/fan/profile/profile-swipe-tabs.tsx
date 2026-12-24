"use client"

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react"

export interface SwipeTab {
  id: string
  label: string
  content: React.ReactNode
}

interface ProfileSwipeTabsProps {
  tabs: SwipeTab[]
  initialId?: string
  onChange?: (id: string) => void
}

/**
 * Pestañas con carrusel horizontal (CSS scroll-snap): el swipe es un atajo,
 * las pestañas siempre se pueden tocar. Los paneles se montan al visitarlos por
 * primera vez (evita fetches innecesarios) y el contenedor adopta la altura del
 * panel activo para no dejar huecos entre paneles de distinta longitud.
 */
export function ProfileSwipeTabs({ tabs, initialId, onChange }: ProfileSwipeTabsProps) {
  const initialIndex = Math.max(0, tabs.findIndex((t) => t.id === initialId))
  const [active, setActive] = useState(initialIndex)
  const [visited, setVisited] = useState<Set<number>>(() => new Set([initialIndex]))
  const [height, setHeight] = useState<number | undefined>(undefined)

  const scrollerRef = useRef<HTMLDivElement>(null)
  const panelRefs = useRef<(HTMLDivElement | null)[]>([])
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const raf = useRef<number | null>(null)

  const reducedMotion = () =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

  const goTo = useCallback((index: number, smooth = true) => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollTo({ left: index * el.clientWidth, behavior: smooth && !reducedMotion() ? "smooth" : "auto" })
  }, [])

  const select = useCallback(
    (index: number) => {
      setActive(index)
      setVisited((prev) => (prev.has(index) ? prev : new Set(prev).add(index)))
      onChange?.(tabs[index].id)
    },
    [onChange, tabs],
  )

  // Posición inicial (p. ej. ?tab=adn) sin animación, solo al montar.
  const showInitial = useEffectEvent(() => {
    if (initialIndex > 0) goTo(initialIndex, false)
  })
  useEffect(() => showInitial(), [])

  // Sincroniza pestaña activa con el scroll (swipe o tap), notificando al asentarse.
  function handleScroll() {
    if (raf.current != null) cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(() => {
      const el = scrollerRef.current
      if (!el || el.clientWidth === 0) return
      const index = Math.round(el.scrollLeft / el.clientWidth)
      if (index !== active && index >= 0 && index < tabs.length) {
        setActive(index)
        setVisited((prev) => (prev.has(index) ? prev : new Set(prev).add(index)))
      }
    })
    if (settleTimer.current) clearTimeout(settleTimer.current)
    settleTimer.current = setTimeout(() => {
      const el = scrollerRef.current
      if (!el || el.clientWidth === 0) return
      const index = Math.round(el.scrollLeft / el.clientWidth)
      if (index >= 0 && index < tabs.length) onChange?.(tabs[index].id)
    }, 150)
  }

  // La altura del contenedor sigue a la del panel activo.
  useEffect(() => {
    const panel = panelRefs.current[active]
    if (!panel) return
    const update = () => setHeight(panel.offsetHeight)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(panel)
    return () => ro.disconnect()
  }, [active, visited])

  // Mantiene el panel alineado si cambia el ancho (rotación / resize).
  useEffect(() => {
    const onResize = () => goTo(active, false)
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [active, goTo])

  // Al activar una pestaña, la barra sticky mantiene visible su botón.
  useEffect(() => {
    tabRefs.current[active]?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [active])

  function handleTabKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
    e.preventDefault()
    const next = Math.min(tabs.length - 1, Math.max(0, active + (e.key === "ArrowRight" ? 1 : -1)))
    select(next)
    goTo(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <div>
      {/* Barra de pestañas — pegada a la tarjeta y fija bajo la navbar */}
      <div
        role="tablist"
        aria-label="Secciones del perfil"
        onKeyDown={handleTabKeyDown}
        className="sticky top-16 z-10 flex border border-t-0 border-black bg-white"
      >
        {tabs.map((tab, i) => {
          const isActive = i === active
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[i] = el
              }}
              role="tab"
              id={`profile-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`profile-panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => {
                select(i)
                goTo(i)
              }}
              className={`flex-1 border-r border-black px-2 py-3 font-mono text-[11px] font-bold uppercase tracking-widest transition-colors last:border-r-0 sm:text-xs ${
                isActive
                  ? "bg-black text-white shadow-[inset_0_-3px_0_0_#FF3B00]"
                  : "bg-white text-black hover:bg-[#F4F1EA]"
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Carrusel */}
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        style={{ height, touchAction: "pan-x pan-y", scrollbarWidth: "none" }}
        className="mt-8 flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((tab, i) => (
          <div
            key={tab.id}
            ref={(el) => {
              panelRefs.current[i] = el
            }}
            role="tabpanel"
            id={`profile-panel-${tab.id}`}
            aria-labelledby={`profile-tab-${tab.id}`}
            aria-hidden={i !== active}
            inert={i !== active}
            className="w-full shrink-0 snap-center self-start"
          >
            {visited.has(i) ? tab.content : null}
          </div>
        ))}
      </div>
    </div>
  )
}
