"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react"
import { AuthModal } from "@/components/auth/auth-modal"
import { EmptyBlock, SkeletonBlock, EDITORIAL_BTN, EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"
import { FilterBar } from "@/components/fan/discovery/filter-bar"
import { ArtistStoryCard } from "@/components/fan/discovery/artist-story-card"
import { StoryRail } from "@/components/fan/discovery/story-rail"
import { artistReason } from "@/lib/discovery/artist-blurb"
import { useLocalPref } from "@/hooks/use-local-pref"
import { useMounted } from "@/hooks/use-mounted"
import { useAuth } from "@/lib/auth-context"
import { getDiscoveryArtists, voteBringThem, removeBringThemVote } from "@/lib/api/discovery"
import type { DiscoveryArtistFilters, DiscoveryArtistSummaryResponse } from "@/lib/api/types/discovery"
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
const NONE: string[] = []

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

/** Lo que se pide: cambia de objeto con cada petición, también al reintentar. */
interface Request {
  mode: Mode
  filters: DiscoveryArtistFilters
}

interface Result {
  request: Request
  artists: DiscoveryArtistSummaryResponse[]
  totalPages: number
  failed: boolean
}

const toggled = (id: string) => (ids: string[]) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])

export function DescubreView() {
  // Los filtros guardados solo existen en el navegador: hasta entonces se enseña el hueco de carga.
  const mounted = useMounted()
  return (
    <>
      <div className="mb-6 border-b-2 border-black pb-4">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-black/60">{"// DESCUBRIMIENTO"}</p>
        <h1 className="mt-1 font-sans text-[1.65rem] font-black uppercase leading-none tracking-tight text-black sm:text-5xl">
          GRESK <span className="text-[#FF3B00]">{"//"}</span> DESCUBRE
        </h1>
      </div>
      {mounted ? <ArtistFeed /> : <FeedSkeleton />}
    </>
  )
}

function FeedSkeleton() {
  return (
    <div className="space-y-4">
      <SkeletonBlock className="h-[28rem]" />
      <SkeletonBlock className="h-[28rem]" />
    </div>
  )
}

function ArtistFeed() {
  const { isLoggedIn } = useAuth()
  const [request, setRequest] = useState<Request>(() => ({ mode: "mix", filters: loadStoredFilters() }))
  const [result, setResult] = useState<Result | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [listeningId, setListeningId] = useState<string | null>(null)
  const [dismissed, setDismissed] = useLocalPref(DISMISSED_KEY, NONE)
  const [saved, setSaved] = useLocalPref(SAVED_KEY, NONE)
  const [wanted, setWanted] = useLocalPref(WANTED_KEY, NONE)
  const [notice, setNotice] = useState<string | null>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const { mode, filters } = request
  const page = filters.page ?? 0
  const pending = result?.request !== request
  const loading = pending && page === 0
  const loadingMore = pending && page > 0
  const artists = result?.artists ?? []
  const hasMore = page < (result?.totalPages ?? 1) - 1

  const setFilters = (next: DiscoveryArtistFilters) => setRequest({ mode, filters: next })

  // Guarda los criterios del usuario, nunca la lista acumulada por el scroll infinito.
  useEffect(() => {
    try {
      sessionStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(filters))
    } catch {
      // sessionStorage no disponible (modo privado, cuota): se sigue sin guardar
    }
  }, [filters])

  useEffect(() => {
    let cancelled = false
    getDiscoveryArtists({ ...request.filters, ...MODE_PRESETS[request.mode] }).then(
      (res) => {
        if (cancelled) return
        setResult((prev) => ({
          request,
          artists: request.filters.page ? [...(prev?.artists ?? []), ...res.content] : res.content,
          totalPages: pagesOf(res),
          failed: false,
        }))
      },
      () => {
        if (!cancelled) setResult((prev) => ({ request, artists: prev?.artists ?? [], totalPages: prev?.totalPages ?? 1, failed: true }))
      },
    )
    return () => { cancelled = true }
  }, [request])

  const loadMore = useEffectEvent(() => setFilters({ ...filters, page: page + 1 }))

  // Scroll infinito: al acercarse al final se pide la siguiente página.
  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !hasMore || pending) return
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && loadMore(), { rootMargin: "600px" })
    io.observe(el)
    return () => io.disconnect()
  }, [hasMore, pending, artists.length])

  async function handleWant(id: string) {
    if (!isLoggedIn) return setAuthOpen(true)
    const already = wanted.includes(id)
    setWanted(toggled(id))
    try {
      if (already) await removeBringThemVote(id)
      else await voteBringThem(id, "DISCOVERY_LIST")
      setNotice(null)
    } catch (e) {
      // Se deshace el cambio optimista y se explica el motivo (límite diario, artista no elegible…).
      setWanted(toggled(id))
      setNotice(e instanceof Error ? e.message : "No se ha podido registrar tu voto.")
    }
  }

  const visible = artists.filter((a) => !dismissed.includes(a.artistId))
  const storyArtists = visible.slice(0, 8)

  return (
    <>
      {mode === "mix" && !loading && <StoryRail artists={storyArtists} />}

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
                onClick={() => setRequest({ mode: m, filters: { ...filters, page: 0 } })}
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
        <FeedSkeleton />
      ) : result?.failed && !isLoggedIn ? (
        <div className="border border-black bg-white p-6 text-center">
          <p className="font-mono text-sm font-bold uppercase tracking-widest text-black">Entra para descubrir artistas</p>
          <button type="button" onClick={() => setAuthOpen(true)} className={`${EDITORIAL_BTN_INVERSE} mt-4 min-h-11`}>
            Iniciar sesión
          </button>
        </div>
      ) : result?.failed ? (
        <div>
          <EmptyBlock title="No se han podido cargar los artistas" />
          <button onClick={() => setFilters({ ...filters })} className={`${EDITORIAL_BTN} mt-3 w-full`}>
            [ REINTENTAR ]
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div>
          <EmptyBlock title="Nada nuevo por aquí" description="Prueba otro ánimo o quita filtros." />
          <button
            type="button"
            onClick={() => {
              setDismissed(NONE)
              setRequest({ mode: "mix", filters: { page: 0, size: filters.size } })
            }}
            className={`${EDITORIAL_BTN} mt-3 w-full`}
          >
            [ EMPEZAR DE NUEVO ]
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((a) => (
            <ArtistStoryCard
              key={a.artistId}
              artist={a}
              reason={artistReason(a)}
              saved={saved.includes(a.artistId)}
              wanted={wanted.includes(a.artistId)}
              listening={listeningId === a.artistId}
              onToggleListen={() => setListeningId((cur) => (cur === a.artistId ? null : a.artistId))}
              onToggleSave={() => setSaved(toggled(a.artistId))}
              onWant={() => handleWant(a.artistId)}
              onDismiss={() => setDismissed(toggled(a.artistId))}
            />
          ))}

          <div ref={sentinelRef} />
          {loadingMore && <SkeletonBlock className="h-40" />}
          {!hasMore && (
            <p className="py-6 text-center font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              [ Has visto todo por ahora ]
            </p>
          )}
        </div>
      )}

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  )
}
