"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ChevronDown, Search } from "lucide-react"
import { SkeletonBlock } from "@/components/ui/editorial"
import type { EnrichedTicket } from "@/hooks/use-enriched-tickets"
import { useNightPlan } from "@/components/fan/night/use-night-plan"
import { NightSearch } from "@/components/fan/night/night-search"
import { NightResults } from "@/components/fan/night/night-results"
import { LastMinute } from "@/components/fan/night/last-minute"
import { YourWeek } from "@/components/fan/night/your-week"
import { NightTimeline, nightAnchor } from "@/components/fan/night/night-timeline"
import { NightSheet } from "@/components/fan/night/night-sheet"

/** Altura de la barra superior global (`Navbar`, h-16). */
const NAVBAR_PX = 64
/** Por debajo de esta línea (navbar + cabecera compacta) se decide qué noche estás viendo. */
const SPY_LINE_PX = 140

/**
 * Cuerpo de Mi Noche: buscador, última hora, tus entradas, "Tu semana" y la línea de tiempo de las
 * próximas 7 noches. Al deslizar, una cabecera compacta dice en qué noche estás y abre la hoja de días.
 * Mientras se busca, todo lo de debajo del buscador se sustituye por los resultados.
 */
export function NightView({
  tickets,
  ticketsRow,
  dayOf,
}: {
  tickets: EnrichedTicket[]
  /** Fila "Mis entradas", que pinta la página. */
  ticketsRow: React.ReactNode
  /** Es día de concierto: el QR ya está arriba y "Tu semana" empieza recogida. */
  dayOf: boolean
}) {
  const { loading, now, nights, week, offers, genres, toItem } = useNightPlan(tickets)
  const [query, setQuery] = useState("")
  const [browseAll, setBrowseAll] = useState(false)
  const [current, setCurrent] = useState(0)
  const [compact, setCompact] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const weekRef = useRef<HTMLDivElement>(null)
  const searching = browseAll || query.trim() !== ""

  // Qué noche está a la vista y si ya se ha pasado "Tu semana" (entonces sale la cabecera compacta).
  useEffect(() => {
    if (searching) return
    let frame = 0
    const update = () => {
      frame = 0
      const weekBottom = weekRef.current?.getBoundingClientRect().bottom ?? Infinity
      setCompact(weekBottom < NAVBAR_PX)
      let visible = 0
      document.querySelectorAll<HTMLElement>("[data-night]").forEach((el) => {
        if (el.getBoundingClientRect().top <= SPY_LINE_PX) visible = Number(el.dataset.night)
      })
      setCurrent(visible)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [searching, loading])

  const goToNight = useCallback((offset: number) => {
    setSheetOpen(false)
    document.getElementById(nightAnchor(offset))?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [])

  const openBrowseAll = useCallback(() => {
    setSheetOpen(false)
    setBrowseAll(true)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [])

  const closeSheet = useCallback(() => setSheetOpen(false), [])

  function clearSearch() {
    setQuery("")
    setBrowseAll(false)
  }

  function focusSearch() {
    window.scrollTo({ top: 0, behavior: "smooth" })
    inputRef.current?.focus({ preventScroll: true })
  }

  const currentNight = nights[current]

  return (
    <div>
      {/* Cabecera compacta al deslizar: en qué noche estás (abre la hoja de días) y buscar */}
      {compact && !searching && currentNight && (
        <div className="fixed left-0 right-0 top-16 z-40 border-b-2 border-black bg-[#F4F1EA]">
          <div className="mx-auto flex h-13 max-w-xl items-center justify-between pl-4 pr-2">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-haspopup="dialog"
              className="flex min-h-11 items-center gap-2"
            >
              <span className="font-sans text-lg font-black uppercase tracking-tight">Mi noche</span>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">
                · {currentNight.short} {currentNight.offset === 0 ? "" : currentNight.dayNum}
              </span>
              <ChevronDown className="h-4 w-4" aria-hidden />
              <span className="sr-only">Cambiar de noche</span>
            </button>
            <button
              type="button"
              onClick={focusSearch}
              aria-label="Buscar eventos"
              className="flex h-11 w-11 items-center justify-center hover:text-[#FF3B00]"
            >
              <Search className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <NightSearch
        ref={inputRef}
        query={query}
        onQueryChange={(q) => {
          setQuery(q)
          if (!q) setBrowseAll(false)
        }}
        genres={genres}
        nights={nights}
        offerCount={offers.length}
      />

      {searching ? (
        <div className="mt-5">
          <NightResults query={query} browseAll={browseAll} now={now} toItem={toItem} onClear={clearSearch} />
        </div>
      ) : loading ? (
        <div className="mt-6 space-y-3">
          <SkeletonBlock className="h-40" />
          <SkeletonBlock className="h-24" />
          <SkeletonBlock className="h-24" />
        </div>
      ) : (
        <>
          <LastMinute offers={offers} now={now} />
          {ticketsRow}
          <div ref={weekRef}>
            <YourWeek nights={nights} week={week} current={current} defaultCollapsed={dayOf} onPick={goToNight} />
          </div>
          <NightTimeline nights={nights} now={now} onBrowseAll={openBrowseAll} />
        </>
      )}

      {sheetOpen && (
        <NightSheet nights={nights} current={current} onPick={goToNight} onBrowseAll={openBrowseAll} onClose={closeSheet} />
      )}
    </div>
  )
}
