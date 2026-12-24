"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  Music2,
  Star,
  MapPin,
  Pencil,
  Trash2,
  Search,
  Users,
  Link2,
  ExternalLink,
  Mail,
  Calendar,
  Tag,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Euro,
  LayoutGrid,
  Rows3,
  SlidersHorizontal,
  Copy,
  Check,
  Download,
} from "lucide-react"
import {
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EmptyBlock,
  SkeletonBlock,
  editorialTabClass,
} from "@/components/ui/editorial"
import type { PromoterArtist, ArtistStatus } from "@/lib/api/types/artist"
import { deleteArtist, getMyArtists, updateArtistStatus } from "@/lib/api/artist"
import { buildArtistsCsv, downloadCsv } from "@/lib/promoter/artist-csv"
import { useAuth } from "@/lib/auth-context"
import { ApiError } from "@/lib/api/client"
import {
  FEE_BUCKETS,
  feeRangeOf,
  formatEuros,
  missingFields,
  originCity,
  parseFollowers,
  shortDate,
} from "@/lib/promoter/artist-filters"
import { ArtistExplorePanel } from "@/components/promoter/artist-explore-panel"
import { ArtistEpkPanel } from "@/components/promoter/artist-epk-panel"
import { ArtistRosterPanel } from "@/components/promoter/artist-roster-panel"
import { ArtistBandMembersPanel } from "@/components/promoter/artist-band-members-panel"
import { ArtistTourHistoryPanel } from "@/components/promoter/artist-tour-history-panel"
import { ArtistTractionPanel } from "@/components/promoter/artist-traction-panel"

// ── Status meta ─────────────────────────────────────────────────────────────

const STATUS_META: Record<ArtistStatus, { label: string; className: string }> =
  {
    confirmed: {
      label: "Confirmado",
      className: "border-black bg-black text-white",
    },
    negotiating: {
      label: "Negociando",
      className: "border-black bg-white text-black",
    },
    available: {
      label: "Disponible",
      className: "border-black/50 bg-[#F4F1EA] text-black/70",
    },
    inactive: {
      label: "Inactivo",
      className: "border-black/20 bg-white text-black/60",
    },
  }

const STATUS_ORDER: Record<ArtistStatus, number> = {
  confirmed: 0,
  negotiating: 1,
  available: 2,
  inactive: 3,
}

// ── Orden ────────────────────────────────────────────────────────────────────

type SortKey = "name" | "status" | "next" | "fee" | "followers" | "events" | "rating"
type SortDir = "asc" | "desc"
type ViewMode = "table" | "cards"
type HiredFilter = "all" | "hired" | "new"

/** Dirección inicial al pulsar una columna: texto A–Z, métricas de mayor a menor. */
const DEFAULT_DIR: Record<SortKey, SortDir> = {
  name: "asc",
  status: "asc",
  next: "asc",
  fee: "desc",
  followers: "desc",
  events: "desc",
  rating: "desc",
}

/** Valor comparable de una columna; null = sin dato (siempre al final). */
function sortValue(a: PromoterArtist, key: SortKey): string | number | null {
  switch (key) {
    case "name":
      return a.name
    case "status":
      return STATUS_ORDER[a.status]
    case "next":
      return a.nextGig ? Date.parse(a.nextGig.date) : null
    case "fee":
      return feeRangeOf(a)?.min ?? null
    case "followers":
      return a.followers ? parseFollowers(a.followers) : null
    case "events":
      return a.eventsPlayed
    case "rating":
      return a.eventsPlayed > 0 ? a.avgRating : null
  }
}

function compareArtists(
  a: PromoterArtist,
  b: PromoterArtist,
  key: SortKey,
  dir: SortDir,
) {
  const va = sortValue(a, key)
  const vb = sortValue(b, key)
  if (va === null && vb === null) return a.name.localeCompare(b.name)
  if (va === null) return 1
  if (vb === null) return -1
  const cmp =
    typeof va === "string" && typeof vb === "string"
      ? va.localeCompare(vb)
      : (va as number) - (vb as number)
  const signed = dir === "asc" ? cmp : -cmp
  return signed !== 0 ? signed : a.name.localeCompare(b.name)
}

// ── Sección principal ────────────────────────────────────────────────────────

const UNDO_MS = 6000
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

export function ArtistsSection() {
  const { isLoggedIn, logout } = useAuth()
  const [artists, setArtists] = useState<PromoterArtist[]>([])
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">("loading")
  const [loadError, setLoadError] = useState("")
  const [loadStatus, setLoadStatus] = useState<number | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<ArtistStatus | "all">("all")
  const [genreFilter, setGenreFilter] = useState("")
  const [cityFilter, setCityFilter] = useState("")
  const [feeFilter, setFeeFilter] = useState("any")
  const [hiredFilter, setHiredFilter] = useState<HiredFilter>("all")
  const [onlyNextEvent, setOnlyNextEvent] = useState(false)
  const [onlyIncomplete, setOnlyIncomplete] = useState(false)
  const [onlyPending, setOnlyPending] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const searchRef = useRef<HTMLInputElement>(null)

  const [sortKey, setSortKey] = useState<SortKey>("name")
  const [sortDir, setSortDir] = useState<SortDir>("asc")
  const [view, setView] = useState<ViewMode>(initialView)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Artistas retirados de la lista a la espera de que venza el plazo de "Deshacer".
  const [pending, setPending] = useState<PromoterArtist[]>([])
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  const load = useCallback(() => {
    getMyArtists()
      .then((list) => {
        setArtists(list)
        setLoadState("ready")
      })
      .catch((e: unknown) => {
        setLoadError(e instanceof Error ? e.message : "No se pudieron cargar los artistas")
        setLoadStatus(e instanceof ApiError ? e.status : null)
        setLoadState("error")
      })
  }, [])

  useEffect(() => {
    if (!isLoggedIn) return
    load()
  }, [isLoggedIn, load])

  function retry() {
    setLoadState("loading")
    load()
  }

  function changeView(next: ViewMode) {
    setView(next)
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next)
    } catch {
      /* localStorage no disponible */
    }
  }

  // Al salir de la pantalla, los borrados pendientes se confirman en lugar de perderse.
  useEffect(() => {
    const pendingTimers = timers.current
    return () => {
      pendingTimers.forEach((timer, id) => {
        clearTimeout(timer)
        deleteArtist(id).catch(() => {/* sin UI donde avisar */})
      })
      pendingTimers.clear()
    }
  }, [])

  // Atajo "/": enfoca el buscador (salvo si ya se está escribiendo en un campo).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return
      if (!searchRef.current) return
      e.preventDefault()
      searchRef.current.focus()
      searchRef.current.select()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  // ── Cambio de estado inline ───────────────────────────────────────────────

  function changeStatus(artist: PromoterArtist, status: ArtistStatus) {
    if (artist.status === status) return
    setActionError(null)
    setArtists((prev) => prev.map((a) => (a.id === artist.id ? { ...a, status } : a)))
    updateArtistStatus(artist.id, status).catch((e: unknown) => {
      setArtists((prev) =>
        prev.map((a) => (a.id === artist.id ? { ...a, status: artist.status } : a)),
      )
      setActionError(
        `No se pudo cambiar el estado de ${artist.name}: ${e instanceof Error ? e.message : "error de red"}`,
      )
    })
  }

  // ── Borrado con deshacer ──────────────────────────────────────────────────

  function requestDelete(artist: PromoterArtist) {
    setActionError(null)
    setArtists((prev) => prev.filter((a) => a.id !== artist.id))
    setPending((prev) => [...prev, artist])
    setExpandedId((cur) => (cur === artist.id ? null : cur))

    timers.current.set(
      artist.id,
      setTimeout(() => commitDelete(artist), UNDO_MS),
    )
  }

  function commitDelete(artist: PromoterArtist) {
    timers.current.delete(artist.id)
    deleteArtist(artist.id)
      .then(() => setPending((prev) => prev.filter((a) => a.id !== artist.id)))
      .catch((e: unknown) => {
        setPending((prev) => prev.filter((a) => a.id !== artist.id))
        setArtists((prev) => [...prev, artist])
        setActionError(
          `No se pudo eliminar a ${artist.name}: ${e instanceof Error ? e.message : "error de red"}`,
        )
      })
  }

  function undoDelete(artist: PromoterArtist) {
    const timer = timers.current.get(artist.id)
    if (timer) clearTimeout(timer)
    timers.current.delete(artist.id)
    setPending((prev) => prev.filter((a) => a.id !== artist.id))
    setArtists((prev) => [...prev, artist])
  }

  // ── Filtros y orden ───────────────────────────────────────────────────────

  const availableGenres = useMemo(
    () => Array.from(new Set(artists.flatMap((a) => a.genres))).sort(),
    [artists],
  )
  const availableCities = useMemo(
    () =>
      Array.from(new Set(artists.map((a) => originCity(a.origin)).filter(Boolean))).sort(
        (a, b) => a.localeCompare(b),
      ),
    [artists],
  )

  // Cifras de cartera: siempre sobre todos los artistas, no sobre el filtro activo.
  const kpis = useMemo(() => {
    const ranges = artists.map((a) => feeRangeOf(a)).filter((r): r is { min: number; max: number } => r !== null)
    const mids = ranges.map((r) => (r.min + r.max) / 2)
    const missing = new Map<string, number>()
    let incomplete = 0
    for (const a of artists) {
      const m = missingFields(a)
      if (m.length > 0) incomplete++
      m.forEach((f) => missing.set(f, (missing.get(f) ?? 0) + 1))
    }
    const topMissing = [...missing.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2)
    return {
      total: artists.length,
      active: artists.filter((a) => a.status !== "inactive").length,
      confirmed: artists.filter((a) => a.status === "confirmed").length,
      negotiating: artists.filter((a) => a.status === "negotiating").length,
      avgFee: mids.length ? mids.reduce((x, y) => x + y, 0) / mids.length : null,
      minFee: ranges.length ? Math.min(...ranges.map((r) => r.min)) : null,
      maxFee: ranges.length ? Math.max(...ranges.map((r) => r.max)) : null,
      noFee: artists.length - ranges.length,
      incomplete,
      incompleteHint: topMissing.map(([f, n]) => `${n} sin ${f}`).join(" · "),
    }
  }, [artists])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const bucket = FEE_BUCKETS.find((b) => b.id === feeFilter) ?? FEE_BUCKETS[0]
    return artists
      .filter((a) => {
        if (
          q &&
          !a.name.toLowerCase().includes(q) &&
          !a.genres.some((g) => g.toLowerCase().includes(q)) &&
          !a.origin.toLowerCase().includes(q)
        )
          return false
        if (statusFilter !== "all" && a.status !== statusFilter) return false
        if (genreFilter && !a.genres.includes(genreFilter)) return false
        if (cityFilter && originCity(a.origin) !== cityFilter) return false
        if (feeFilter !== "any") {
          const range = feeRangeOf(a)
          if (!range || !bucket.test(range)) return false
        }
        if (hiredFilter === "hired" && a.eventsPlayed === 0) return false
        if (hiredFilter === "new" && a.eventsPlayed > 0) return false
        if (onlyNextEvent && !a.nextGig) return false
        if (onlyIncomplete && missingFields(a).length === 0) return false
        if (onlyPending && (a.pendingDocAlerts ?? 0) + (a.openContracts ?? 0) === 0) return false
        return true
      })
      .sort((a, b) => compareArtists(a, b, sortKey, sortDir))
  }, [
    artists,
    search,
    statusFilter,
    genreFilter,
    cityFilter,
    feeFilter,
    hiredFilter,
    onlyNextEvent,
    onlyIncomplete,
    onlyPending,
    sortKey,
    sortDir,
  ])

  const activeFilters =
    (search.trim() ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (genreFilter ? 1 : 0) +
    (cityFilter ? 1 : 0) +
    (feeFilter !== "any" ? 1 : 0) +
    (hiredFilter !== "all" ? 1 : 0) +
    (onlyNextEvent ? 1 : 0) +
    (onlyIncomplete ? 1 : 0) +
    (onlyPending ? 1 : 0)

  const filterCount = activeFilters - (search.trim() ? 1 : 0)

  function clearFilters() {
    setSearch("")
    setStatusFilter("all")
    setGenreFilter("")
    setCityFilter("")
    setFeeFilter("any")
    setHiredFilter("all")
    setOnlyNextEvent(false)
    setOnlyIncomplete(false)
    setOnlyPending(false)
  }

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(key)
      setSortDir(DEFAULT_DIR[key])
    }
  }

  const toggleExpanded = (id: string) =>
    setExpandedId((cur) => (cur === id ? null : id))

  // La selección solo cuenta artistas visibles: filtrar no deja selecciones ocultas.
  const selectedArtists = useMemo(
    () => filtered.filter((a) => selected.has(a.id)),
    [filtered, selected],
  )
  const allSelected = filtered.length > 0 && selectedArtists.length === filtered.length

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleSelectAll() {
    setSelected(allSelected ? new Set() : new Set(filtered.map((a) => a.id)))
  }

  function exportSelected() {
    const date = new Date().toISOString().slice(0, 10)
    downloadCsv(`artistas-${date}.csv`, buildArtistsCsv(selectedArtists))
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <section>
      {loadState === "loading" && (
        <div className="space-y-3" aria-busy="true">
          <SkeletonBlock className="h-11" />
          <SkeletonBlock className="h-9" />
          <SkeletonBlock className="h-16" />
          <SkeletonBlock className="h-16" />
          <SkeletonBlock className="h-16" />
        </div>
      )}

      {loadState === "error" && (
        <div role="alert" className="border-2 border-[#FF3B00] bg-white px-6 py-10 text-center">
          {loadStatus === 401 || loadStatus === 403 ? (
            <>
              <p className="font-mono text-sm font-bold uppercase tracking-widest text-[#c42e00]">
                {loadStatus === 401 ? "Tu sesión ha caducado" : "Esta cuenta no es de promotora"}
              </p>
              <p className="mx-auto mt-2 max-w-sm font-mono text-xs text-black/60">
                {loadStatus === 401
                  ? "Vuelve a iniciar sesión para ver tus artistas."
                  : "Los artistas solo están disponibles para cuentas de promotora. Cierra sesión y entra con una cuenta de promotora."}
              </p>
              <button
                onClick={logout}
                className={`${EDITORIAL_BTN_INVERSE} mt-5`}
              >
                Cerrar sesión
              </button>
            </>
          ) : (
            <>
              <p className="font-mono text-sm font-bold uppercase tracking-widest text-[#c42e00]">
                No se pudieron cargar tus artistas
              </p>
              <p className="mx-auto mt-2 max-w-sm font-mono text-xs text-black/60">{loadError}</p>
              <button onClick={retry} className={`${EDITORIAL_BTN_INVERSE} mt-5`}>
                Reintentar
              </button>
            </>
          )}
        </div>
      )}

      {loadState === "ready" && artists.length === 0 && pending.length === 0 && (
        <div className="space-y-4">
          <EmptyBlock
            title="Aún no tienes artistas"
            description="Añade tu primer artista para poder asignarlo a eventos."
          />
          <div className="text-center">
            <Link href="/promoter/artists/new" className={EDITORIAL_BTN_INVERSE}>
              + Añadir artista
            </Link>
          </div>
        </div>
      )}

      {loadState === "ready" && (artists.length > 0 || pending.length > 0) && (
        <>
          {/* Pulso de la cartera */}
          <section
            aria-label="Resumen de la cartera"
            className="mb-6 grid grid-cols-2 gap-px border border-black bg-black lg:grid-cols-4"
          >
            <Kpi
              label="Cartera"
              value={String(kpis.total)}
              hint={`${kpis.active} activos · ${kpis.confirmed} confirmados`}
            />
            <Kpi
              label="En negociación"
              value={String(kpis.negotiating)}
              hint={statusFilter === "negotiating" ? "filtrando · quitar" : "pulsa para filtrar"}
              active={statusFilter === "negotiating"}
              onClick={
                kpis.negotiating > 0 || statusFilter === "negotiating"
                  ? () => setStatusFilter((cur) => (cur === "negotiating" ? "all" : "negotiating"))
                  : undefined
              }
            />
            <Kpi
              label="Caché medio"
              value={kpis.avgFee !== null ? formatEuros(kpis.avgFee) : "—"}
              hint={
                kpis.minFee !== null && kpis.maxFee !== null
                  ? `${formatEuros(kpis.minFee)}–${formatEuros(kpis.maxFee)}${kpis.noFee > 0 ? ` · ${kpis.noFee} sin caché` : ""}`
                  : "sin cachés indicados"
              }
            />
            <Kpi
              label="Fichas incompletas"
              value={String(kpis.incomplete)}
              hint={
                onlyIncomplete
                  ? "filtrando · quitar"
                  : kpis.incomplete > 0
                    ? kpis.incompleteHint
                    : "todo al día"
              }
              alert={kpis.incomplete > 0}
              active={onlyIncomplete}
              onClick={kpis.incomplete > 0 || onlyIncomplete ? () => setOnlyIncomplete((v) => !v) : undefined}
            />
          </section>

          {/* Controles: buscador + acceso a filtros + vista */}
          <div className="mb-4 space-y-3">
            <div className="flex flex-wrap items-stretch gap-2">
              <div className="flex min-w-0 flex-1 basis-56 items-center gap-2 border border-black bg-white px-3 py-2 focus-within:bg-[#F4F1EA]">
                <Search className="h-4 w-4 shrink-0 text-black" />
                <input
                  ref={searchRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setSearch("")
                      e.currentTarget.blur()
                    }
                  }}
                  placeholder="BUSCAR POR NOMBRE, GÉNERO O CIUDAD…"
                  aria-label="Buscar artistas"
                  className="min-w-0 flex-1 bg-transparent font-mono text-sm uppercase tracking-widest text-black outline-none placeholder:text-black/60"
                />
                {search ? (
                  <button
                    onClick={() => setSearch("")}
                    aria-label="Limpiar búsqueda"
                    className="font-mono text-xs font-bold text-black/65 hover:text-[#c42e00]"
                  >
                    <span aria-hidden>[ X ]</span>
              <span className="sr-only">Cerrar aviso</span>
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
                  onClick={() => changeView("table")}
                  label="Vista tabla"
                  icon={Rows3}
                />
                <ViewToggle
                  active={view === "cards"}
                  onClick={() => changeView("cards")}
                  label="Vista tarjetas"
                  icon={LayoutGrid}
                />
              </div>
            </div>

            {/* Filtros avanzados (plegados por defecto) */}
            {filtersOpen && (
              <div id="artist-filters" className="space-y-3 border border-black bg-white p-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(["all", "confirmed", "negotiating", "available", "inactive"] as const).map((s) => (
                    <Pill key={s} active={statusFilter === s} onClick={() => setStatusFilter(s)}>
                      {s === "all" ? "Todos" : STATUS_META[s].label}
                    </Pill>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <FilterSelect
                    label="Género"
                    value={genreFilter}
                    onChange={setGenreFilter}
                    options={[
                      { value: "", label: "Todos los géneros" },
                      ...availableGenres.map((g) => ({ value: g, label: g })),
                    ]}
                  />
                  <FilterSelect
                    label="Ciudad"
                    value={cityFilter}
                    onChange={setCityFilter}
                    options={[
                      { value: "", label: "Todas las ciudades" },
                      ...availableCities.map((c) => ({ value: c, label: c })),
                    ]}
                  />
                  <FilterSelect
                    label="Caché"
                    value={feeFilter}
                    onChange={setFeeFilter}
                    options={FEE_BUCKETS.map((b) => ({ value: b.id, label: b.label }))}
                  />
                  <FilterSelect
                    label="Historial"
                    value={hiredFilter}
                    onChange={(v) => setHiredFilter(v as HiredFilter)}
                    options={[
                      { value: "all", label: "Todos" },
                      { value: "hired", label: "Ya contratados" },
                      { value: "new", label: "Sin contratar" },
                    ]}
                  />
                  <Pill active={onlyNextEvent} onClick={() => setOnlyNextEvent((v) => !v)}>
                    Con próximo bolo
                  </Pill>
                  <Pill active={onlyPending} onClick={() => setOnlyPending((v) => !v)}>
                    Con pendientes
                  </Pill>
                  <Pill active={onlyIncomplete} onClick={() => setOnlyIncomplete((v) => !v)}>
                    Ficha incompleta
                  </Pill>
                </div>
              </div>
            )}

            {/* Resumen + orden (tarjetas) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60" aria-live="polite">
                {activeFilters > 0
                  ? `${filtered.length} de ${artists.length} artistas`
                  : `${artists.length} artistas · ${artists.filter((a) => a.status === "confirmed").length} confirmados`}
                {activeFilters > 0 && (
                  <button
                    onClick={clearFilters}
                    className="ml-3 text-black underline decoration-black/30 underline-offset-4 hover:text-[#c42e00]"
                  >
                    Limpiar · {activeFilters}
                  </button>
                )}
              </p>
              {view === "cards" && (
                <FilterSelect
                  label="Ordenar"
                  value={`${sortKey}:${sortDir}`}
                  onChange={(v) => {
                    const [k, d] = v.split(":") as [SortKey, SortDir]
                    setSortKey(k)
                    setSortDir(d)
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
          </div>

          {selectedArtists.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-2 border-black bg-black px-3 py-2 text-white">
              <p className="font-mono text-xs font-bold uppercase tracking-widest" aria-live="polite">
                {selectedArtists.length}{" "}
                {selectedArtists.length === 1 ? "seleccionado" : "seleccionados"}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={exportSelected}
                  className="flex items-center gap-1.5 border border-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest transition-colors hover:bg-white hover:text-black"
                >
                  <Download className="h-3 w-3" />
                  Exportar CSV
                </button>
                <button
                  onClick={() => setSelected(new Set())}
                  className="font-mono text-[11px] font-bold uppercase tracking-widest text-white/70 hover:text-[#FF3B00]"
                >
                  Quitar selección
                </button>
              </div>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="space-y-4">
              <EmptyBlock
                title="Sin resultados"
                description="Ningún artista cumple estos filtros."
              />
              <div className="text-center">
                <button onClick={clearFilters} className={EDITORIAL_BTN_INVERSE}>
                  Limpiar filtros
                </button>
              </div>
            </div>
          ) : view === "table" ? (
            <ArtistTable
              artists={filtered}
              sortKey={sortKey}
              sortDir={sortDir}
              onSort={toggleSort}
              expandedId={expandedId}
              onToggle={toggleExpanded}
              onDelete={requestDelete}
              onStatusChange={changeStatus}
              selected={selected}
              allSelected={allSelected}
              onSelect={toggleSelect}
              onSelectAll={toggleSelectAll}
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((artist) => (
                <ArtistCard
                  key={artist.id}
                  artist={artist}
                  expanded={expandedId === artist.id}
                  onToggle={() => toggleExpanded(artist.id)}
                  onDelete={() => requestDelete(artist)}
                  onStatusChange={(status) => changeStatus(artist, status)}
                  selected={selected.has(artist.id)}
                  onSelect={() => toggleSelect(artist.id)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Avisos: deshacer borrado y errores de acción */}
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-4 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 flex-col gap-2"
      >
        {pending.map((a) => (
          <div
            key={a.id}
            className="flex items-center justify-between gap-4 border-2 border-black bg-black px-4 py-3 text-white"
          >
            <p className="min-w-0 truncate font-mono text-xs uppercase tracking-widest">
              <span className="font-bold">{a.name}</span> eliminado
            </p>
            <button
              onClick={() => undoDelete(a)}
              className="shrink-0 font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00] hover:text-white"
            >
              Deshacer
            </button>
          </div>
        ))}
        {actionError && (
          <div className="flex items-start justify-between gap-4 border-2 border-[#FF3B00] bg-white px-4 py-3">
            <p className="font-mono text-xs text-[#c42e00]">{actionError}</p>
            <button
              onClick={() => setActionError(null)}
              className="shrink-0 font-mono text-xs font-bold text-black/60 hover:text-[#c42e00]"
            >
              <span aria-hidden>[ X ]</span>
              <span className="sr-only">Cerrar aviso</span>
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

// ── Tabla ────────────────────────────────────────────────────────────────────

const COLUMNS: { key: SortKey; label: string; className?: string }[] = [
  { key: "name", label: "Artista" },
  { key: "status", label: "Estado" },
  { key: "next", label: "Próximo bolo" },
  { key: "fee", label: "Caché" },
  { key: "followers", label: "Seguidores" },
  { key: "events", label: "Eventos" },
  { key: "rating", label: "Nota" },
]

function ArtistTable({
  artists,
  sortKey,
  sortDir,
  onSort,
  expandedId,
  onToggle,
  onDelete,
  onStatusChange,
  selected,
  allSelected,
  onSelect,
  onSelectAll,
}: {
  artists: PromoterArtist[]
  sortKey: SortKey
  sortDir: SortDir
  onSort: (key: SortKey) => void
  expandedId: string | null
  onToggle: (id: string) => void
  onDelete: (artist: PromoterArtist) => void
  onStatusChange: (artist: PromoterArtist, status: ArtistStatus) => void
  selected: Set<string>
  allSelected: boolean
  onSelect: (id: string) => void
  onSelectAll: () => void
}) {
  return (
    <div className={`overflow-x-auto ${EDITORIAL_CARD}`}>
      <table className="w-full min-w-[980px] border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-black bg-[#F4F1EA]">
            <th scope="col" className="w-10 px-3 py-2">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={onSelectAll}
                aria-label="Seleccionar todos los artistas visibles"
                className="h-4 w-4 cursor-pointer accent-black"
              />
            </th>
            {COLUMNS.map((col) => {
              const active = sortKey === col.key
              const Icon = active ? (sortDir === "asc" ? ChevronUp : ChevronDown) : ChevronsUpDown
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={active ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
                  className="px-3 py-2"
                >
                  <button
                    onClick={() => onSort(col.key)}
                    className={`flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest transition-colors hover:text-[#c42e00] ${
                      active ? "text-black" : "text-black/65"
                    }`}
                  >
                    {col.label}
                    <Icon className="h-3 w-3" />
                  </button>
                </th>
              )
            })}
            <th scope="col" className="px-3 py-2 text-right font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody>
          {artists.map((artist) => (
            <ArtistRow
              key={artist.id}
              artist={artist}
              expanded={expandedId === artist.id}
              onToggle={() => onToggle(artist.id)}
              onDelete={() => onDelete(artist)}
              onStatusChange={(status) => onStatusChange(artist, status)}
              selected={selected.has(artist.id)}
              onSelect={() => onSelect(artist.id)}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ArtistRow({
  artist,
  expanded,
  onToggle,
  onDelete,
  onStatusChange,
  selected,
  onSelect,
}: {
  artist: PromoterArtist
  expanded: boolean
  onToggle: () => void
  onDelete: () => void
  onStatusChange: (status: ArtistStatus) => void
  selected: boolean
  onSelect: () => void
}) {
  return (
    <>
      <tr
        className={`border-b border-black/20 align-middle ${
          selected ? "bg-[#FF3B00]/10" : expanded ? "bg-[#F4F1EA]" : "hover:bg-[#F4F1EA]/60"
        }`}
      >
        <td className="w-10 px-3 py-3">
          <input
            type="checkbox"
            checked={selected}
            onChange={onSelect}
            aria-label={`Seleccionar a ${artist.name}`}
            className="h-4 w-4 cursor-pointer accent-black"
          />
        </td>
        <td className="px-3 py-3">
          <button
            onClick={onToggle}
            aria-expanded={expanded}
            className="relative flex w-full items-center gap-3 text-left"
          >
            <span className="sr-only">{expanded ? "Ocultar" : "Ver"} ficha de </span>
            <span className="relative h-11 w-11 shrink-0 overflow-hidden border border-black bg-[#F4F1EA]">
              {artist.imageUrl ? (
                <Image src={artist.imageUrl} alt="" fill sizes="44px" className="object-cover grayscale" />
              ) : (
                <span className="flex h-full w-full items-center justify-center">
                  <Music2 className="h-4 w-4 text-black/55" />
                </span>
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-sans text-sm font-black uppercase leading-tight tracking-tight text-black">
                {artist.name}
              </span>
              <span className="mt-0.5 block truncate font-mono text-[11px] uppercase tracking-widest text-black/60">
                {artist.origin}
                {artist.genres.length > 0 && ` · ${artist.genres.slice(0, 2).join(" / ")}`}
              </span>
            </span>
            <ChevronDown
              className={`ml-auto h-3.5 w-3.5 shrink-0 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
            />
          </button>
        </td>
        <td className="px-3 py-3">
          <StatusSelect artist={artist} onChange={onStatusChange} />
          <PendingBadges artist={artist} className="mt-1.5" />
        </td>
        <td className="px-3 py-3">
          <NextGig artist={artist} />
        </td>
        <td className="whitespace-nowrap px-3 py-3 font-mono text-xs font-bold text-black">
          {artist.fee || <Dash />}
        </td>
        <td className="whitespace-nowrap px-3 py-3 font-mono text-xs font-bold text-black">
          {artist.followers || <Dash />}
        </td>
        <td className="px-3 py-3 font-mono text-xs font-bold text-black">
          {artist.eventsPlayed}
          {artist.lastEventDate && (
            <span className="mt-0.5 block whitespace-nowrap text-[11px] font-normal uppercase tracking-widest text-black/65">
              último {shortDate(artist.lastEventDate)}
            </span>
          )}
        </td>
        <td className="px-3 py-3">
          {artist.eventsPlayed > 0 ? (
            <span className="flex items-center gap-1 font-mono text-xs font-bold text-black">
              <Star className="h-3.5 w-3.5 fill-black text-black" />
              {artist.avgRating.toFixed(1)}
            </span>
          ) : (
            <Dash />
          )}
        </td>
        <td className="px-3 py-3">
          <div className="flex items-center justify-end gap-1.5">
            <CopyEmailButton email={artist.contact} name={artist.name} />
            <IconLink href={`mailto:${artist.contact}`} label={`Escribir a ${artist.name}`}>
              <Mail className="h-3.5 w-3.5" />
            </IconLink>
            <IconLink href={`/promoter/artists/${artist.id}/edit`} label={`Editar ${artist.name}`} internal>
              <Pencil className="h-3.5 w-3.5" />
            </IconLink>
            <button
              onClick={onDelete}
              aria-label={`Eliminar ${artist.name}`}
              title="Eliminar"
              className="flex h-8 w-8 items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-black">
          <td colSpan={COLUMNS.length + 2} className="p-0">
            <ArtistDetail artist={artist} />
          </td>
        </tr>
      )}
    </>
  )
}

/** Estado editable: se ve como la etiqueta de siempre, pero es un desplegable. */
function StatusSelect({
  artist,
  onChange,
}: {
  artist: PromoterArtist
  onChange: (status: ArtistStatus) => void
}) {
  const meta = STATUS_META[artist.status]
  return (
    <span className="relative inline-block">
      <select
        value={artist.status}
        onChange={(e) => onChange(e.target.value as ArtistStatus)}
        aria-label={`Estado de ${artist.name}`}
        className={`cursor-pointer appearance-none border py-1 pl-2 pr-6 font-mono text-[11px] font-bold uppercase tracking-widest outline-none focus-visible:outline-2 focus-visible:outline-[#FF3B00] ${meta.className}`}
      >
        {(Object.keys(STATUS_META) as ArtistStatus[]).map((s) => (
          <option key={s} value={s} className="bg-white text-black">
            {STATUS_META[s].label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2" />
    </span>
  )
}

/** Copia el email al portapapeles y confirma con un icono durante un instante. */
function CopyEmailButton({ email, name }: { email: string; name: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle")

  async function copy() {
    try {
      await navigator.clipboard.writeText(email)
      setState("copied")
    } catch {
      setState("failed")
    }
    setTimeout(() => setState("idle"), 1800)
  }

  return (
    <button
      onClick={copy}
      aria-label={`Copiar email de ${name}`}
      title={state === "copied" ? "Email copiado" : state === "failed" ? "No se pudo copiar" : `Copiar ${email}`}
      className={`flex h-8 w-8 items-center justify-center border border-black transition-colors ${
        state === "copied"
          ? "bg-black text-white"
          : state === "failed"
            ? "border-[#FF3B00] text-[#c42e00]"
            : "bg-white text-black hover:bg-black hover:text-white"
      }`}
    >
      {state === "copied" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      <span className="sr-only" role="status">
        {state === "copied" ? "Email copiado" : state === "failed" ? "No se pudo copiar" : ""}
      </span>
    </button>
  )
}

function Kpi({
  label,
  value,
  hint,
  alert,
  active,
  onClick,
}: {
  label: string
  value: string
  hint: string
  alert?: boolean
  active?: boolean
  onClick?: () => void
}) {
  const body = (
    <>
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">{label}</p>
      <p className={`mt-1 font-sans text-3xl font-black leading-none ${alert ? "text-[#c42e00]" : "text-black"}`}>
        {value}
      </p>
      <p className="mt-1.5 truncate font-mono text-[11px] uppercase tracking-widest text-black/65">{hint}</p>
    </>
  )
  return onClick ? (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`p-4 text-left transition-colors hover:bg-[#F4F1EA] ${active ? "bg-[#F4F1EA]" : "bg-white"}`}
    >
      {body}
    </button>
  ) : (
    <div className="bg-white p-4">{body}</div>
  )
}

/** Próximo bolo con la promotora: fecha y ciudad, con el nombre del evento debajo. */
function NextGig({ artist }: { artist: PromoterArtist }) {
  const gig = artist.nextGig
  if (!gig) return <Dash />
  return (
    <div className="min-w-0">
      <p className="whitespace-nowrap font-mono text-xs font-bold uppercase tracking-widest text-black">
        {shortDate(gig.date)}
        {gig.city && <span className="font-normal text-black/60"> · {gig.city}</span>}
      </p>
      <p
        className="mt-0.5 max-w-[11rem] truncate font-mono text-[11px] uppercase tracking-widest text-black/65"
        title={gig.title}
      >
        {gig.kind === "BOOKING" ? "Contratación · " : ""}
        {gig.title}
      </p>
    </div>
  )
}

/** Pendientes del artista: documentos por caducar (naranja) y contratos sin firmar. */
function PendingBadges({ artist, className = "" }: { artist: PromoterArtist; className?: string }) {
  const docs = artist.pendingDocAlerts ?? 0
  const contracts = artist.openContracts ?? 0
  if (docs === 0 && contracts === 0) return null
  return (
    <span className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {docs > 0 && (
        <span
          title={`${docs} ${docs === 1 ? "documento por caducar" : "documentos por caducar"}`}
          className="border border-[#FF3B00] px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]"
        >
          {docs} {docs === 1 ? "doc" : "docs"}
        </span>
      )}
      {contracts > 0 && (
        <span
          title={`${contracts} ${contracts === 1 ? "contrato sin firmar" : "contratos sin firmar"}`}
          className="border border-black px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black"
        >
          {contracts} {contracts === 1 ? "contrato" : "contratos"}
        </span>
      )}
    </span>
  )
}

function Dash() {
  return <span className="font-mono text-xs text-black/55" aria-label="Sin dato">—</span>
}

function IconLink({
  href,
  label,
  internal,
  children,
}: {
  href: string
  label: string
  internal?: boolean
  children: React.ReactNode
}) {
  const className =
    "flex h-8 w-8 items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
  return internal ? (
    <Link href={href} aria-label={label} title={label} className={className}>
      {children}
    </Link>
  ) : (
    <a href={href} aria-label={label} title={label} className={className}>
      {children}
    </a>
  )
}

// ── Artist Card ──────────────────────────────────────────────────────────────

function ArtistCard({
  artist,
  expanded,
  onToggle,
  onDelete,
  onStatusChange,
  selected,
  onSelect,
}: {
  artist: PromoterArtist
  expanded: boolean
  onToggle: () => void
  onDelete: () => void
  onStatusChange: (status: ArtistStatus) => void
  selected: boolean
  onSelect: () => void
}) {
  return (
    <article className={`group overflow-hidden ${EDITORIAL_CARD} ${selected ? "outline outline-2 outline-[#FF3B00]" : ""}`}>
      {/* Cabecera siempre visible */}
      <div className="flex flex-col gap-4 p-5 sm:flex-row">
        {/* Foto */}
        <div className="relative h-24 w-24 shrink-0 overflow-hidden border border-black bg-[#F4F1EA]">
          {artist.imageUrl ? (
            <Image
              src={artist.imageUrl}
              alt={artist.name}
              fill
              sizes="96px"
              className="object-cover grayscale"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Music2 className="h-8 w-8 text-black/55" />
            </div>
          )}
        </div>

        {/* Info principal */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={onSelect}
                  aria-label={`Seleccionar a ${artist.name}`}
                  className="h-4 w-4 cursor-pointer accent-black"
                />
                <StatusSelect artist={artist} onChange={onStatusChange} />
                {artist.spotifyLinked && (
                  <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/70">
                    Spotify ✓
                  </span>
                )}
                <PendingBadges artist={artist} />
              </div>
              {artist.nextGig && (
                <div className="mt-2">
                  <NextGig artist={artist} />
                </div>
              )}
              <h3 className="mt-1.5 font-sans text-xl font-black uppercase leading-tight tracking-tight text-black">
                {artist.name}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-widest text-black/60">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {artist.origin}
                </span>
                <span className="flex items-center gap-1">
                  <Tag className="h-3 w-3" />
                  {artist.genres.join(" · ")}
                </span>
              </div>
            </div>

            {/* Rating */}
            <div className="shrink-0 text-right">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                Nota
              </p>
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-black text-black" />
                <span className="font-sans text-lg font-black text-black">
                  {artist.avgRating.toFixed(1)}
                </span>
              </div>
            </div>
          </div>

          {/* Stats inline */}
          <div className="grid grid-cols-3 gap-2">
            <InlineStat
              icon={Calendar}
              label="Eventos"
              value={artist.eventsPlayed.toString()}
            />
            <InlineStat
              icon={Users}
              label="Seguidores"
              value={artist.followers}
            />
            <InlineStat icon={Euro} label="Caché" value={artist.fee} />
          </div>

          {/* Géneros chips */}
          <div className="flex flex-wrap gap-1.5">
            {artist.genres.map((g) => (
              <span
                key={g}
                className="border border-black bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black"
              >
                {g}
              </span>
            ))}
            {artist.tags.map((t) => (
              <span
                key={t}
                className="border border-black/20 bg-white px-2 py-1 font-mono text-[11px] uppercase tracking-widest text-black/60"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Panel expandible con transición */}
      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${
          expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <ArtistDetail artist={artist} />
        </div>
      </div>

      {/* Footer acciones */}
      <div className="flex items-center justify-between gap-2 border-t border-black px-5 py-3">
        <button
          onClick={onToggle}
          aria-expanded={expanded}
          className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#c42e00]"
        >
          {expanded ? "Ver menos" : "Ver ficha completa"}
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-300 ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </button>

        <div className="flex items-center gap-2">
          {/* Contacto rápido */}
          <CopyEmailButton email={artist.contact} name={artist.name} />
          <IconLink href={`mailto:${artist.contact}`} label={`Escribir a ${artist.name}`}>
            <Mail className="h-3.5 w-3.5" />
          </IconLink>
          {artist.socialInstagram && (
            <IconLink href={artist.socialInstagram} label="Instagram">
              <Link2 className="h-3.5 w-3.5" />
            </IconLink>
          )}
          {artist.socialSpotify && (
            <IconLink href={artist.socialSpotify} label="Spotify">
              <ExternalLink className="h-3.5 w-3.5" />
            </IconLink>
          )}

          <span className="h-4 w-px bg-black/30" />

          <Link
            href={`/promoter/artists/${artist.id}/edit`}
            className="flex items-center gap-1 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
          >
            <Pencil className="h-3 w-3" />
            Editar
          </Link>
          <button
            onClick={onDelete}
            aria-label={`Eliminar ${artist.name}`}
            title="Eliminar"
            className="flex h-8 w-8 items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  )
}

// ── Artist Detail (expandible) ───────────────────────────────────────────────

type DetailTab = "resumen" | "epk" | "roster" | "banda" | "historico" | "traccion" | "explora"

const DETAIL_TABS: { id: DetailTab; label: string }[] = [
  { id: "resumen", label: "Resumen" },
  { id: "epk", label: "EPK" },
  { id: "roster", label: "Equipo" },
  { id: "banda", label: "Banda" },
  { id: "historico", label: "Histórico" },
  { id: "traccion", label: "Tracción" },
  { id: "explora", label: "Explora" },
]

function ArtistDetail({ artist }: { artist: PromoterArtist }) {
  const [tab, setTab] = useState<DetailTab>("resumen")

  return (
    <div className="space-y-5 border-t border-black bg-[#F4F1EA] p-5">
      <div className="flex flex-wrap gap-2">
        {DETAIL_TABS.map((t) => (
          <Pill key={t.id} active={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
          </Pill>
        ))}
      </div>

      {tab === "resumen" && (
        <>
          {/* Bio */}
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
              Biografía
            </p>
            <p className="mt-2 text-sm leading-relaxed text-black">
              {artist.bio || "Sin biografía."}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Contacto */}
            <div className="border border-black bg-white p-4">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                Contacto / Representante
              </p>
              <a
                href={`mailto:${artist.contact}`}
                className="mt-1.5 flex items-center gap-2 font-mono text-sm font-bold text-black transition-colors hover:text-[#c42e00]"
              >
                <Mail className="h-3.5 w-3.5" />
                {artist.contact}
              </a>
            </div>

            {/* Redes */}
            <div className="border border-black bg-white p-4">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                Redes sociales
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                {artist.socialSpotify && (
                  <a
                    href={artist.socialSpotify}
                    className="flex items-center gap-1.5 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Spotify
                  </a>
                )}
                {artist.socialInstagram && (
                  <a
                    href={artist.socialInstagram}
                    className="flex items-center gap-1.5 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
                  >
                    <Link2 className="h-3 w-3" />
                    Instagram
                  </a>
                )}
                {!artist.socialSpotify && !artist.socialInstagram && (
                  <p className="font-mono text-xs uppercase tracking-widest text-black/65">Sin redes añadidas</p>
                )}
              </div>
            </div>
          </div>

          {/* Historial de eventos */}
          <div className="border border-black bg-white p-4">
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
              Contrataciones contigo
            </p>
            <div className="mt-3 flex items-center gap-6">
              <div>
                <p className="font-sans text-2xl font-black text-black">
                  {artist.eventsPlayed}
                </p>
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                  Eventos
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-black text-black" />
                  <p className="font-sans text-2xl font-black text-black">
                    {artist.avgRating.toFixed(1)}
                  </p>
                </div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                  Nota media
                </p>
              </div>
              <div>
                <p className="font-sans text-2xl font-black text-black">{artist.fee || "—"}</p>
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                  Caché
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {tab === "epk" && <ArtistEpkPanel artistId={artist.id} />}
      {tab === "roster" && <ArtistRosterPanel artistId={artist.id} />}
      {tab === "banda" && <ArtistBandMembersPanel artistId={artist.id} />}
      {tab === "historico" && <ArtistTourHistoryPanel artistId={artist.id} />}
      {tab === "traccion" && <ArtistTractionPanel artistId={artist.id} />}
      {tab === "explora" && <ArtistExplorePanel artistId={artist.id} />}
    </div>
  )
}

// ── Inline Stat ──────────────────────────────────────────────────────────────

function InlineStat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value: string
}) {
  return (
    <div className="border border-black bg-white px-3 py-2">
      <div className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-widest text-black/65">
        <Icon className="h-2.5 w-2.5" />
        {label}
      </div>
      <p className="mt-0.5 truncate font-mono text-xs font-black text-black">{value || "—"}</p>
    </div>
  )
}

// ── Controles ────────────────────────────────────────────────────────────────

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button onClick={onClick} aria-pressed={active} className={editorialTabClass(active)}>
      {children}
    </button>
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
