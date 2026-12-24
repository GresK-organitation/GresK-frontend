"use client"

import { useState } from "react"
import { SlidersHorizontal } from "lucide-react"
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Pill } from "@/components/fan/discovery/filter-pill"
import { FilterBarAdvancedFields, countAdvancedFilters } from "@/components/fan/discovery/filter-bar-advanced-fields"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"
import { GENRE_LABELS } from "@/lib/api/discovery"
import type { DiscoveryArtistFilters, MusicGenre, DiscoverySort } from "@/lib/api/types/discovery"

const GENRES: MusicGenre[] = [
  "ROCK", "POP", "TECHNO", "REGGAETON", "HIP_HOP", "HOUSE", "INDIE", "METAL",
  "TRAP", "JAZZ", "CLASSICAL", "FLAMENCO", "R_AND_B", "PUNK", "LATIN_JAZZ", "ELECTRONIC",
]
const SORTS: { value: DiscoverySort; label: string }[] = [
  { value: "GRESK_SCORE", label: "GresK Score" },
  { value: "SMALLEST", label: "Más pequeños primero" },
  { value: "MOST_RECENT", label: "Más recientes" },
  { value: "EARLIEST_DISCOVERY", label: "Descubrimientos más antiguos" },
]
const DEFAULT_SORT: DiscoverySort = "GRESK_SCORE"

function toggleInList<T extends string>(list: T[] | undefined, value: T): T[] {
  const current = list ?? []
  return current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
}

function countFilters(filters: DiscoveryArtistFilters): number {
  return (
    (filters.genres?.length ?? 0) + (filters.sort && filters.sort !== DEFAULT_SORT ? 1 : 0) + countAdvancedFilters(filters)
  )
}

/**
 * Filtros de artistas: en pantalla solo hay un botón `[ FILTROS · n ]` y las etiquetas de lo activo
 * (cada una se quita con un toque). Todo lo demás vive en una hoja inferior.
 * `leading` es el contenido de la misma fila (p. ej. el selector de modo).
 */
export function FilterBar({
  filters,
  onChange,
  leading,
  showFilters = true,
}: {
  filters: DiscoveryArtistFilters
  onChange: (filters: DiscoveryArtistFilters) => void
  leading?: React.ReactNode
  /** Oculta el botón y las etiquetas cuando el modo actual no usa filtros. */
  showFilters?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const count = countFilters(filters)
  const advancedCount = countAdvancedFilters(filters)
  const sort = filters.sort ?? DEFAULT_SORT

  function clearAll() {
    onChange({ page: 0, size: filters.size })
  }

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between gap-2">
        {leading}
        {showFilters && (
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button type="button" aria-label="Filtros" className={`${EDITORIAL_BTN} shrink-0 whitespace-nowrap px-3! py-2! text-[11px]! tracking-wider!`}>
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {count > 0 && <span className="ml-1.5">{count}</span>}
              </button>
            </SheetTrigger>
            <SheetContent
              side="bottom"
              className="max-h-[85vh] overflow-y-auto rounded-none border-t-2 border-black bg-[#F4F1EA] text-black"
            >
              <SheetHeader>
                <SheetTitle className="font-sans font-black uppercase tracking-tight text-black">
                  <span className="text-[#FF3B00]">{"//"}</span> Filtros
                </SheetTitle>
                <SheetDescription className="sr-only">Filtros de artistas</SheetDescription>
              </SheetHeader>

              <div className="space-y-5 px-4 pb-6">
                <div>
                  <span className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                    Género
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {GENRES.map((genre) => (
                      <Pill
                        key={genre}
                        active={(filters.genres ?? []).includes(genre)}
                        onClick={() => onChange({ ...filters, genres: toggleInList(filters.genres, genre), page: 0 })}
                      >
                        {GENRE_LABELS[genre]}
                      </Pill>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                    Ordenar por
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SORTS.map((s) => (
                      <Pill key={s.value} active={sort === s.value} onClick={() => onChange({ ...filters, sort: s.value, page: 0 })}>
                        {s.label}
                      </Pill>
                    ))}
                  </div>
                </div>

                <div className="border-t border-black pt-3">
                  <button
                    type="button"
                    onClick={() => setMoreOpen((o) => !o)}
                    className="flex w-full items-center justify-between font-mono text-xs font-bold uppercase tracking-widest text-black hover:text-[#FF3B00]"
                  >
                    <span>
                      Más opciones{advancedCount > 0 ? ` · ${advancedCount}` : ""}
                    </span>
                    <span>{moreOpen ? "[ - ]" : "[ + ]"}</span>
                  </button>
                  {moreOpen && (
                    <div className="mt-3">
                      <FilterBarAdvancedFields filters={filters} onChange={onChange} />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={clearAll} disabled={count === 0} className={EDITORIAL_BTN}>
                    [ LIMPIAR ]
                  </button>
                  <button type="button" onClick={() => setOpen(false)} className={EDITORIAL_BTN_INVERSE}>
                    [ VER ARTISTAS ]
                  </button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        )}
      </div>

      {showFilters && count > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {(filters.genres ?? []).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => onChange({ ...filters, genres: toggleInList(filters.genres, g), page: 0 })}
              aria-label={`Quitar ${GENRE_LABELS[g]}`}
              className="bg-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white hover:bg-[#FF3B00] hover:text-black"
            >
              {GENRE_LABELS[g]} ×
            </button>
          ))}
          {filters.sort && filters.sort !== DEFAULT_SORT && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, sort: undefined, page: 0 })}
              className="bg-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white hover:bg-[#FF3B00] hover:text-black"
            >
              {SORTS.find((s) => s.value === filters.sort)?.label} ×
            </button>
          )}
          {advancedCount > 0 && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="border border-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black hover:bg-black hover:text-white"
            >
              +{advancedCount} ajustes
            </button>
          )}
          <button
            type="button"
            onClick={clearAll}
            className="ml-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black/50 underline underline-offset-2 hover:text-[#FF3B00]"
          >
            Limpiar
          </button>
        </div>
      )}
    </div>
  )
}
