"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { EDITORIAL_BTN_INVERSE, EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import type { PromoterArtist } from "@/lib/api/types/artist"
import { useAuth } from "@/lib/auth-context"
import { buildArtistsCsv, downloadCsv } from "@/lib/promoter/artist-csv"
import { ArtistCard } from "./artist-card"
import { ArtistKpis } from "./artist-kpis"
import { ActionNotices, LoadError, SelectionBar } from "./artist-notices"
import { ArtistTable } from "./artist-table"
import { ArtistToolbar } from "./artist-toolbar"
import {
  compareArtists,
  DEFAULT_DIR,
  matchesFilters,
  NO_FILTERS,
  portfolioKpis,
  type ArtistFilters,
  type SortDir,
  type SortKey,
  type ViewMode,
} from "./list-model"
import { useArtists } from "./use-artists"

const VIEW_STORAGE_KEY = "gresk_artists_view"

/** Vista guardada, o tarjetas en pantallas estrechas. Solo se pinta tras cargar los datos, así que no afecta a la hidratación. */
function initialView(): ViewMode {
  if (typeof window === "undefined") return "table"
  try {
    const saved = localStorage.getItem(VIEW_STORAGE_KEY)
    if (saved === "table" || saved === "cards") return saved
  } catch {
    /* localStorage no disponible */
  }
  return window.innerWidth < 640 ? "cards" : "table"
}

/** La cartera de artistas de la promotora, en tabla o en tarjetas. */
export function ArtistsSection() {
  const { logout } = useAuth()
  const {
    artists, pending, loadState, loadError, loadStatus, retry, changeStatus, requestDelete, undoDelete, actionError, dismissError,
  } = useArtists()

  const [filters, setFilters] = useState<ArtistFilters>(NO_FILTERS)
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "name", dir: "asc" })
  const [view, setView] = useState<ViewMode>(initialView)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const kpis = useMemo(() => portfolioKpis(artists), [artists])
  const filtered = useMemo(
    () => artists.filter((a) => matchesFilters(a, filters)).sort((a, b) => compareArtists(a, b, sort.key, sort.dir)),
    [artists, filters, sort],
  )
  // La selección solo cuenta artistas visibles: filtrar no deja selecciones ocultas.
  const selectedArtists = useMemo(() => filtered.filter((a) => selected.has(a.id)), [filtered, selected])
  const allSelected = filtered.length > 0 && selectedArtists.length === filtered.length

  const changeFilters = (change: Partial<ArtistFilters>) => setFilters((prev) => ({ ...prev, ...change }))
  const toggleExpanded = (id: string) => setExpandedId((cur) => (cur === id ? null : id))

  function changeView(next: ViewMode) {
    setView(next)
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next)
    } catch {
      /* localStorage no disponible */
    }
  }

  function toggleSort(key: SortKey) {
    setSort((prev) =>
      prev.key === key ? { key, dir: prev.dir === "asc" ? "desc" : "asc" } : { key, dir: DEFAULT_DIR[key] },
    )
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function remove(artist: PromoterArtist) {
    setExpandedId((cur) => (cur === artist.id ? null : cur))
    requestDelete(artist)
  }

  function exportSelected() {
    const date = new Date().toISOString().slice(0, 10)
    downloadCsv(`artistas-${date}.csv`, buildArtistsCsv(selectedArtists))
  }

  if (loadState === "loading") {
    return (
      <section className="space-y-3" aria-busy="true">
        <SkeletonBlock className="h-11" />
        <SkeletonBlock className="h-9" />
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-16" />
      </section>
    )
  }

  if (loadState === "error") {
    return (
      <section>
        <LoadError status={loadStatus} message={loadError} onRetry={retry} onLogout={logout} />
      </section>
    )
  }

  return (
    <section>
      {artists.length === 0 && pending.length === 0 ? (
        <div className="space-y-4">
          <EmptyBlock title="Aún no tienes artistas" description="Añade tu primer artista para poder asignarlo a eventos." />
          <div className="text-center">
            <Link href="/promoter/artists/new" className={EDITORIAL_BTN_INVERSE}>
              + Añadir artista
            </Link>
          </div>
        </div>
      ) : (
        <>
          <ArtistKpis kpis={kpis} filters={filters} onChange={changeFilters} />
          <ArtistToolbar
            artists={artists}
            filters={filters}
            onChange={changeFilters}
            shown={filtered.length}
            view={view}
            onView={changeView}
            sort={sort}
            onSort={setSort}
          />

          {selectedArtists.length > 0 && (
            <SelectionBar count={selectedArtists.length} onExport={exportSelected} onClear={() => setSelected(new Set())} />
          )}

          {filtered.length === 0 ? (
            <div className="space-y-4">
              <EmptyBlock title="Sin resultados" description="Ningún artista cumple estos filtros." />
              <div className="text-center">
                <button onClick={() => setFilters(NO_FILTERS)} className={EDITORIAL_BTN_INVERSE}>
                  Limpiar filtros
                </button>
              </div>
            </div>
          ) : view === "table" ? (
            <ArtistTable
              artists={filtered}
              sortKey={sort.key}
              sortDir={sort.dir}
              onSort={toggleSort}
              expandedId={expandedId}
              onToggle={toggleExpanded}
              onDelete={remove}
              onStatusChange={changeStatus}
              selected={selected}
              allSelected={allSelected}
              onSelect={toggleSelect}
              onSelectAll={() => setSelected(allSelected ? new Set() : new Set(filtered.map((a) => a.id)))}
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((artist) => (
                <ArtistCard
                  key={artist.id}
                  artist={artist}
                  expanded={expandedId === artist.id}
                  onToggle={() => toggleExpanded(artist.id)}
                  onDelete={() => remove(artist)}
                  onStatusChange={(status) => changeStatus(artist, status)}
                  selected={selected.has(artist.id)}
                  onSelect={() => toggleSelect(artist.id)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <ActionNotices pending={pending} error={actionError} onUndo={undoDelete} onDismiss={dismissError} />
    </section>
  )
}
