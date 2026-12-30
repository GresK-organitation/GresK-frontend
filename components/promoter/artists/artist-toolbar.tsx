"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { LayoutGrid, Rows3, Search, SlidersHorizontal } from "lucide-react"
import type { PromoterArtist } from "@/lib/api/types/artist"
import { FEE_BUCKETS, originCity } from "@/lib/promoter/artist-filters"
import { Pill } from "./artist-bits"
import {
  countFilters,
  NO_FILTERS,
  STATUS_META,
  type ArtistFilters,
  type HiredFilter,
  type SortDir,
  type SortKey,
  type ViewMode,
} from "./list-model"

interface FilterProps {
  artists: PromoterArtist[]
  filters: ArtistFilters
  onChange: (change: Partial<ArtistFilters>) => void
}

interface Sort {
  key: SortKey
  dir: SortDir
}

/** Buscador, filtros, vista y orden de la cartera. */
export function ArtistToolbar({ artists, filters, onChange, shown, view, onView, sort, onSort }: FilterProps & {
  /** Cuántos artistas cumplen los filtros. */
  shown: number
  view: ViewMode
  onView: (view: ViewMode) => void
  sort: Sort
  onSort: (sort: Sort) => void
}) {
  const [filtersOpen, setFiltersOpen] = useState(false)
  const searchRef = useSlashToFocus()
  const filterCount = countFilters({ ...filters, search: "" })

  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-wrap items-stretch gap-2">
        <div className="flex min-w-0 flex-1 basis-56 items-center gap-2 border border-black bg-white px-3 py-2 focus-within:bg-[#F4F1EA]">
          <Search className="h-4 w-4 shrink-0 text-black" />
          <input
            ref={searchRef}
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                onChange({ search: "" })
                e.currentTarget.blur()
              }
            }}
            placeholder="BUSCAR POR NOMBRE, GÉNERO O CIUDAD…"
            aria-label="Buscar artistas"
            className="min-w-0 flex-1 bg-transparent font-mono text-sm uppercase tracking-widest text-black outline-none placeholder:text-black/60"
          />
          {filters.search ? (
            <button
              onClick={() => onChange({ search: "" })}
              className="font-mono text-xs font-bold text-black/65 hover:text-[#c42e00]"
            >
              <span aria-hidden>[ X ]</span>
              <span className="sr-only">Borrar la búsqueda</span>
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              title='Pulsa "/" para buscar'
              className="hidden border border-black/30 px-1.5 font-mono text-[11px] font-bold text-black/60 sm:block"
            >
              /
            </kbd>
          )}
        </div>

        <button
          onClick={() => setFiltersOpen((v) => !v)}
          aria-expanded={filtersOpen}
          aria-controls="artist-filters"
          className={`flex items-center gap-2 border border-black px-3 font-mono text-xs font-bold uppercase tracking-widest transition-colors ${
            filtersOpen || filterCount > 0
              ? "bg-black text-white"
              : "bg-white text-black hover:bg-black hover:text-white"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filtros{filterCount > 0 && ` · ${filterCount}`}
        </button>

        <div className="flex" role="group" aria-label="Tipo de vista">
          <ViewToggle
            active={view === "table"}
            onClick={() => onView("table")}
            label="Vista tabla"
            icon={Rows3}
          />
          <ViewToggle
            active={view === "cards"}
            onClick={() => onView("cards")}
            label="Vista tarjetas"
            icon={LayoutGrid}
          />
        </div>
      </div>

      {filtersOpen && <AdvancedFilters artists={artists} filters={filters} onChange={onChange} />}
      <ListSummary
        artists={artists}
        filters={filters}
        onChange={onChange}
        shown={shown}
        view={view}
        sort={sort}
        onSort={onSort}
      />
    </div>
  )
}

/** Atajo "/": enfoca el buscador, salvo si ya se está escribiendo en un campo. */
function useSlashToFocus() {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return
      if (!ref.current) return
      e.preventDefault()
      ref.current.focus()
      ref.current.select()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])
  return ref
}

function AdvancedFilters({ artists, filters, onChange }: FilterProps) {
  const genres = useMemo(() => Array.from(new Set(artists.flatMap((a) => a.genres))).sort(), [artists])
  const cities = useMemo(
    () => Array.from(new Set(artists.map((a) => originCity(a.origin)).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [artists],
  )

  return (
    <div id="artist-filters" className="space-y-3 border border-black bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "confirmed", "negotiating", "available", "inactive"] as const).map((s) => (
          <Pill key={s} active={filters.status === s} onClick={() => onChange({ status: s })}>
            {s === "all" ? "Todos" : STATUS_META[s].label}
          </Pill>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect
          label="Género"
          value={filters.genre}
          onChange={(genre) => onChange({ genre })}
          options={[
            { value: "", label: "Todos los géneros" },
            ...genres.map((g) => ({ value: g, label: g })),
          ]}
        />
        <FilterSelect
          label="Ciudad"
          value={filters.city}
          onChange={(city) => onChange({ city })}
          options={[
            { value: "", label: "Todas las ciudades" },
            ...cities.map((c) => ({ value: c, label: c })),
          ]}
        />
        <FilterSelect
          label="Caché"
          value={filters.fee}
          onChange={(fee) => onChange({ fee })}
          options={FEE_BUCKETS.map((b) => ({ value: b.id, label: b.label }))}
        />
        <FilterSelect
          label="Historial"
          value={filters.hired}
          onChange={(v) => onChange({ hired: v as HiredFilter })}
          options={[
            { value: "all", label: "Todos" },
            { value: "hired", label: "Ya contratados" },
            { value: "new", label: "Sin contratar" },
          ]}
        />
        <Pill active={filters.onlyNextEvent} onClick={() => onChange({ onlyNextEvent: !filters.onlyNextEvent })}>
          Con próximo bolo
        </Pill>
        <Pill active={filters.onlyPending} onClick={() => onChange({ onlyPending: !filters.onlyPending })}>
          Con pendientes
        </Pill>
        <Pill active={filters.onlyIncomplete} onClick={() => onChange({ onlyIncomplete: !filters.onlyIncomplete })}>
          Ficha incompleta
        </Pill>
      </div>
    </div>
  )
}

function ListSummary({ artists, filters, onChange, shown, view, sort, onSort }: FilterProps & {
  shown: number
  view: ViewMode
  sort: Sort
  onSort: (sort: Sort) => void
}) {
  const active = countFilters(filters)
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60" aria-live="polite">
        {active > 0
          ? `${shown} de ${artists.length} artistas`
          : `${artists.length} artistas · ${artists.filter((a) => a.status === "confirmed").length} confirmados`}
        {active > 0 && (
          <button
            onClick={() => onChange(NO_FILTERS)}
            className="ml-3 text-black underline decoration-black/30 underline-offset-4 hover:text-[#c42e00]"
          >
            Limpiar · {active}
          </button>
        )}
      </p>
      {view === "cards" && (
        <FilterSelect
          label="Ordenar"
          value={`${sort.key}:${sort.dir}`}
          onChange={(v) => {
            const [key, dir] = v.split(":") as [SortKey, SortDir]
            onSort({ key, dir })
          }}
          options={[
            { value: "name:asc", label: "Nombre A–Z" },
            { value: "status:asc", label: "Estado" },
            { value: "next:asc", label: "Próximo bolo" },
            { value: "fee:desc", label: "Caché ↓" },
            { value: "fee:asc", label: "Caché ↑" },
            { value: "followers:desc", label: "Seguidores ↓" },
            { value: "events:desc", label: "Eventos ↓" },
            { value: "rating:desc", label: "Nota ↓" },
          ]}
        />
      )}
    </div>
  )
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className="border border-black bg-white px-3 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black outline-none focus:bg-[#F4F1EA]"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

function ViewToggle({
  active,
  onClick,
  label,
  icon: Icon,
}: {
  active: boolean
  onClick: () => void
  label: string
  icon: React.ElementType
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={`flex h-9 w-9 items-center justify-center border border-black transition-colors ${
        active ? "bg-black text-white" : "bg-white text-black hover:bg-[#F4F1EA]"
      }`}
    >
      <Icon className="h-4 w-4" />
    </button>
  )
}
