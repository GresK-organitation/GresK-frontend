"use client"

import { Fragment, useCallback, useEffect, useRef, useState } from "react"
import { AuthModal } from "@/components/auth/auth-modal"
import { EmptyBlock, SkeletonBlock, EDITORIAL_BTN } from "@/components/ui/editorial"
import { FilterBar } from "@/components/discovery/filter-bar"
import { ArtistStoryCard } from "@/components/discovery/artist-story-card"
import { StoryRail } from "@/components/discovery/story-rail"
import { MusicCard, StickyPlayer, LABEL_PHRASE, FALLBACK_PHRASE } from "@/components/dashboard/music-recommendations"
import { artistReason } from "@/lib/discovery/artist-blurb"
import type { DashboardMusic } from "@/lib/api/user"
import { useAuth } from "@/lib/auth-context"
import {
  getDiscoveryArtists,
  voteBringThem,
  removeBringThemVote,
  type DiscoveryArtistFilters,
  type DiscoveryArtistSummaryResponse,
} from "@/lib/api/discovery"
import { totalPages as pagesOf } from "@/lib/api/page"

type Mode = "mix" | "nuevos" | "semana"

const MODE_LABELS: Record<Mode, string> = {
  mix: "Mix",
  nuevos: "Nuevos",
  semana: "Esta semana",
}

/** Cada ánimo es un preset sobre los filtros avanzados; el usuario no tiene que configurar nada. */
const MODE_PRESETS: Record<Mode, Partial<DiscoveryArtistFilters>> = {
  mix: {},
  nuevos: { sort: "MOST_RECENT" },
  semana: { liveFilter: "THIS_WEEK" },
}

const FILTERS_STORAGE_KEY = "gresk_descubre_filters"
const DISMISSED_KEY = "gresk_explora_dismissed"
const SAVED_KEY = "gresk_explora_saved"
const WANTED_KEY = "gresk_explora_wanted"
const TRACKS_PER_BREAK = 3
const ARTISTS_PER_BREAK = 5

function loadStoredFilters(): DiscoveryArtistFilters {
  const fallback: DiscoveryArtistFilters = { page: 0, size: 12 }
  try {
    const raw = sessionStorage.getItem(FILTERS_STORAGE_KEY)
    if (!raw) return fallback
    return { ...(JSON.parse(raw) as DiscoveryArtistFilters), page: 0 }
  } catch {
    return fallback
  }
}

function loadSet(key: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(key) ?? "[]") as string[])
  } catch {
    return new Set()
  }
}

function persistSet(key: string, set: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]))
  } catch {
    // almacenamiento no disponible: la preferencia dura solo la sesión
  }
}

export function DescubreView({
  favoriteGenres = [],
  embedded = false,
  tracks = [],
}: {
  favoriteGenres?: string[]
  /** Sin cabecera propia: la pone la página que lo contiene (Explora). */
  embedded?: boolean
  /** Canciones recomendadas: se intercalan como carruseles entre los artistas en "Mix". */
  tracks?: DashboardMusic[]
}) {
  const { isLoggedIn } = useAuth()
  const [mode, setMode] = useState<Mode>("mix")
  // Los filtros guardados solo existen en el navegador: se restauran tras montar
  // (no en el estado inicial) para que el HTML del servidor y el del cliente coincidan.
  const [filters, setFilters] = useState<DiscoveryArtistFilters>({ page: 0, size: 12 })
  const [filtersRestored, setFiltersRestored] = useState(false)
  const [artists, setArtists] = useState<DiscoveryArtistSummaryResponse[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [activeTrack, setActiveTrack] = useState<DashboardMusic | null>(null)
  const [listeningId, setListeningId] = useState<string | null>(null)
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const [saved, setSaved] = useState<Set<string>>(new Set())
  const [wanted, setWanted] = useState<Set<string>>(new Set())
  const [notice, setNotice] = useState<string | null>(null)

  const isLoadMoreRef = useRef(false)
  const sentinelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setFilters(loadStoredFilters())
    setFiltersRestored(true)
    setDismissed(loadSet(DISMISSED_KEY))
    setSaved(loadSet(SAVED_KEY))
    setWanted(loadSet(WANTED_KEY))
  }, [])

  // Persiste los criterios del usuario, nunca la lista acumulada por el scroll infinito.
  useEffect(() => {
    if (!filtersRestored) return
    try {
      sessionStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(filters))
    } catch {
      // sessionStorage no disponible (modo privado, cuota) — degradar sin persistencia
    }
  }, [filters, filtersRestored])

  useEffect(() => {
    if (!filtersRestored) return

    const wasLoadMore = isLoadMoreRef.current
    if (wasLoadMore) setLoadingMore(true)
    else setLoading(true)
    setError(null)

    getDiscoveryArtists({ ...filters, ...MODE_PRESETS[mode] })
      .then((res) => {
        // Los géneros del perfil no filtran (sería quedarse sin sorpresas): solo suben de posición
        // a los artistas que encajan dentro de cada página.
        const fits = (a: DiscoveryArtistSummaryResponse) => a.genres.some((g) => favoriteGenres.includes(g))
        const ordered = [...res.content].sort((a, b) => Number(fits(b)) - Number(fits(a)))
        setArtists((prev) => (wasLoadMore ? [...prev, ...ordered] : ordered))
        setTotalPages(pagesOf(res))
      })
      .catch(() => setError("No se han podido cargar los artistas."))
      .finally(() => {
        isLoadMoreRef.current = false
        setLoading(false)
        setLoadingMore(false)
      })
    // favoriteGenres solo afecta al orden dentro de la página: no debe relanzar la petición.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, filters, filtersRestored])

  const page = filters.page ?? 0
  const hasMore = page < totalPages - 1

  const loadMore = useCallback(() => {
    if (isLoadMoreRef.current) return
    isLoadMoreRef.current = true
    setFilters((f) => ({ ...f, page: (f.page ?? 0) + 1 }))
  }, [])

  // Scroll infinito: al acercarse al final se pide la siguiente página.
  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !hasMore || loading || loadingMore) return
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && loadMore(), { rootMargin: "600px" })
    io.observe(el)
    return () => io.disconnect()
  }, [hasMore, loading, loadingMore, loadMore, artists.length])

  function changeMode(m: Mode) {
    setMode(m)
    setFilters((f) => ({ ...f, page: 0 }))
  }

  function toggleIn(setter: typeof setSaved, key: string, id: string) {
    setter((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      persistSet(key, next)
      return next
    })
  }

  async function handleWant(id: string) {
    if (!isLoggedIn) return setAuthOpen(true)
    const already = wanted.has(id)
    toggleIn(setWanted, WANTED_KEY, id)
    try {
      if (already) await removeBringThemVote(id)
      else await voteBringThem(id, "DISCOVERY_LIST")
      setNotice(null)
    } catch (e) {
      // Se deshace el cambio optimista y se explica el motivo (límite diario, artista no elegible…).
      toggleIn(setWanted, WANTED_KEY, id)
      setNotice(e instanceof Error ? e.message : "No se ha podido registrar tu voto.")
    }
  }

  const visible = artists.filter((a) => !dismissed.has(a.artistId))
  const storyArtists = visible.slice(0, 8)

  return (
    <>
      {!embedded && (
        <div className="mb-6 border-b-2 border-black pb-4">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-black/50">{"// DESCUBRIMIENTO"}</p>
          <h1 className="mt-1 font-sans text-[1.65rem] font-black uppercase leading-none tracking-tight text-black sm:text-5xl">
            GRESK <span className="text-[#FF3B00]">{"//"}</span> DESCUBRE
          </h1>
        </div>
      )}

      {mode === "mix" && !loading && <StoryRail artists={storyArtists} favoriteGenres={favoriteGenres} />}

      <FilterBar
        filters={filters}
        onChange={setFilters}
        leading={
          <div role="tablist" className="flex border border-black">
            {(Object.keys(MODE_LABELS) as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => changeMode(m)}
                className={`whitespace-nowrap px-2.5 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  mode === m ? "bg-black text-white" : "bg-white text-black hover:bg-[#F4F1EA]"
                }`}
              >
                {MODE_LABELS[m]}
              </button>
            ))}
          </div>
        }
      />

      {notice && (
        <p className="mb-3 border border-black bg-white p-3 font-mono text-[11px] font-bold uppercase leading-snug tracking-wide text-black">
          [ ! ] {notice}
        </p>
      )}

      {loading ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-[28rem]" />
          <SkeletonBlock className="h-[28rem]" />
        </div>
      ) : error ? (
        <div>
          <EmptyBlock title="No se han podido cargar los artistas" />
          <button onClick={() => setFilters((f) => ({ ...f }))} className={`${EDITORIAL_BTN} mt-3 w-full`}>
            [ REINTENTAR ]
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div>
          <EmptyBlock title="Nada nuevo por aquí" description="Prueba otro ánimo o quita filtros." />
          <button
            type="button"
            onClick={() => {
              persistSet(DISMISSED_KEY, new Set())
              setDismissed(new Set())
              setFilters({ page: 0, size: filters.size })
              setMode("mix")
            }}
            className={`${EDITORIAL_BTN} mt-3 w-full`}
          >
            [ EMPEZAR DE NUEVO ]
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((a, i) => {
            const breakIdx = (i + 1) % ARTISTS_PER_BREAK === 0 ? (i + 1) / ARTISTS_PER_BREAK - 1 : -1
            const group =
              mode === "mix" && breakIdx >= 0
                ? tracks.slice(breakIdx * TRACKS_PER_BREAK, (breakIdx + 1) * TRACKS_PER_BREAK)
                : []
            return (
              <Fragment key={a.artistId}>
                <ArtistStoryCard
                  artist={a}
                  reason={artistReason(a, favoriteGenres)}
                  saved={saved.has(a.artistId)}
                  wanted={wanted.has(a.artistId)}
                  listening={listeningId === a.artistId}
                  onToggleListen={() => setListeningId((cur) => (cur === a.artistId ? null : a.artistId))}
                  onToggleSave={() => toggleIn(setSaved, SAVED_KEY, a.artistId)}
                  onWant={() => handleWant(a.artistId)}
                  onDismiss={() => toggleIn(setDismissed, DISMISSED_KEY, a.artistId)}
                />
                {group.length > 0 && (
                  <section className="bg-black py-4">
                    <p className="mb-3 px-4 font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">
                      [ SUENA PARA TI ]
                    </p>
                    <div className="flex snap-x gap-3 overflow-x-auto px-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {group.map((track) => (
                        <div key={track.spotifyUrl} className="snap-start">
                          <MusicCard
                            track={track}
                            phrase={(track.label && LABEL_PHRASE[track.label]) ?? FALLBACK_PHRASE}
                            isActive={activeTrack?.spotifyUrl === track.spotifyUrl}
                            onClick={() =>
                              setActiveTrack((prev) => (prev?.spotifyUrl === track.spotifyUrl ? null : track))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </Fragment>
            )
          })}

          <div ref={sentinelRef} />
          {loadingMore && <SkeletonBlock className="h-40" />}
          {!hasMore && (
            <p className="py-6 text-center font-mono text-[11px] font-bold uppercase tracking-widest text-black/40">
              [ Has visto todo por ahora ]
            </p>
          )}
        </div>
      )}

      {activeTrack && <StickyPlayer track={activeTrack} visible onClose={() => setActiveTrack(null)} />}

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  )
}
