"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Search } from "lucide-react"
import { AuthModal } from "@/components/auth/auth-modal"
import { Navbar } from "@/components/navigation/navbar"
import { FeedCard, type FeedItem } from "@/components/fan/explora/feed-card"
import { buildFeedItem, eventDistances } from "@/components/fan/explora/feed-item"
import { GigsSection } from "@/components/fan/explora/gigs-section"
import { LivelyVenues, SomeoneWasThere, TopLive, usePulse } from "@/components/fan/explora/pulse"
import { NewcomerGrid } from "@/components/fan/explora/shelves"
import { useArtistPages, useUpcomingEvents } from "@/components/fan/explora/use-explora-data"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import { useDiscoveryLog } from "@/hooks/use-discovery-log"
import { type Coords } from "@/hooks/use-geolocation"
import { useLocalText } from "@/hooks/use-local-pref"
import { useAuth } from "@/lib/auth-context"
import { usePlayer } from "@/lib/player-context"
import type { DiscoveryArtistSummaryResponse } from "@/lib/api/types/discovery"

const CITY_KEY = "gresk_explora_city"
const DAY_MS = 24 * 60 * 60 * 1000

// La ciudad y la posición sobreviven a la visita a una ficha.
let savedScroll = 0

/**
 * Explora: un solo recorrido hacia abajo, sin botones de filtro.
 * Artista del día, conciertos cercanos, artistas y recién llegados, con el pulso de la comunidad intercalado.
 * Plan y fases pendientes en `docs/planning/PLAN_EXPLORA.md`.
 */
export function ExploraView({ favoriteGenres }: { favoriteGenres: string[] }) {
  const { isLoggedIn } = useAuth()
  const log = useDiscoveryLog()
  const { events, thisWeek } = useUpcomingEvents()
  const pulse = usePulse(String(isLoggedIn))
  const [savedCity, saveCity] = useLocalText(CITY_KEY)
  const city = savedCity ?? ""
  const player = usePlayer()
  const [authOpen, setAuthOpen] = useState(false)
  const [coords, setCoords] = useState<Coords | null>(null)
  const [today] = useState(() => Math.floor(Date.now() / DAY_MS))
  const sentinelRef = useRef<HTMLDivElement>(null)
  const restoredRef = useRef(false)

  function applyCity(next: string) {
    savedScroll = 0
    saveCity(next.trim())
  }

  const reloadKey = String(isLoggedIn)
  const cityFilter = city || undefined
  const feed = useArtistPages({ city: cityFilter, sort: "FEED" }, favoriteGenres, reloadKey)
  const newest = useArtistPages({ city: cityFilter, sort: "MOST_RECENT" }, [], reloadKey)
  const { hasMore, loading, loadMore, error } = feed

  // Scroll infinito: al acercarse al final se pide la siguiente página.
  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !hasMore || loading || error) return
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && loadMore(), { rootMargin: "600px" })
    io.observe(el)
    return () => io.disconnect()
  }, [hasMore, loading, error, loadMore])

  // La posición se apunta al tocar cualquier enlace (no al hacer scroll: Next sube arriba al navegar).
  useEffect(() => {
    const remember = (e: MouseEvent) => {
      if ((e.target as Element).closest("a")) savedScroll = window.scrollY
    }
    document.addEventListener("click", remember, true)
    return () => document.removeEventListener("click", remember, true)
  }, [])

  useEffect(() => {
    if (restoredRef.current || feed.artists.length === 0) return
    restoredRef.current = true
    const target = savedScroll
    if (target > 0) setTimeout(() => window.scrollTo(0, target), 60)
  }, [feed.artists.length])

  const distances = eventDistances(events, coords)
  const newestIds = new Set(newest.artists.slice(0, 4).map((a) => a.artistId))

  const toItem = (a: DiscoveryArtistSummaryResponse) =>
    buildFeedItem(a, { events, thisWeek, distances, favoriteGenres, newestIds })

  // El artista del día sale de la primera página, con foto si la hay, y cambia cada día.
  const firstPage = feed.artists.slice(0, 10)
  const withPhoto = firstPage.filter((a) => a.imageAssetId || a.spotifyImageUrl)
  const candidates = withPhoto.length > 0 ? withPhoto : firstPage
  const daily = candidates.length > 0 ? candidates[today % candidates.length] : null
  const others = feed.artists.filter((a) => a.artistId !== daily?.artistId)
  const newcomers = newest.artists.filter((a) => a.artistId !== daily?.artistId).slice(0, 4).map(toItem)

  // Escuchar, abrir y guardar quedan en el registro local que usan Mi Noche y tu Perfil.
  function renderCard(item: FeedItem, shape: "hero" | "tall" | "short") {
    const isSaved = log.entries.some((e) => e.artistId === item.artistId && e.sources.includes("save"))
    return (
      <FeedCard
        key={item.artistId}
        item={item}
        shape={shape}
        saved={isSaved}
        listening={player.current?.artistId === item.artistId}
        onToggleListen={(embed) => {
          if (player.current?.artistId !== item.artistId) log.discover(item.artist, "listen")
          player.toggle({ artistId: item.artistId, name: item.name, embed })
        }}
        onToggleSave={() => (isSaved ? log.forget(item.artistId, "save") : log.discover(item.artist, "save"))}
        onOpen={() => log.discover(item.artist, "ficha")}
      />
    )
  }

  function renderError() {
    if (error === "login") {
      return (
        <div className="border border-black bg-white p-6 text-center">
          <p className="font-mono text-sm font-bold uppercase tracking-widest text-black">Entra para descubrir artistas</p>
          <button type="button" onClick={() => setAuthOpen(true)} className={`${EDITORIAL_BTN_INVERSE} mt-4 min-h-11`}>
            Iniciar sesión
          </button>
        </div>
      )
    }
    return (
      <div>
        <EmptyBlock title="No se han podido cargar los artistas" />
        <button type="button" onClick={feed.retry} className={`${EDITORIAL_BTN} mt-3 min-h-11 w-full`}>
          Reintentar
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F4F1EA]">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col gap-6 px-4 pb-32 pt-20">
        <header className="flex items-center justify-between">
          <h1 className="font-sans text-2xl! font-black uppercase tracking-tight text-black">Explora</h1>
          <Link href="/descubre" aria-label="Buscar artistas" className="flex h-11 w-11 items-center justify-center text-black">
            <Search className="h-5 w-5" aria-hidden />
          </Link>
        </header>

        {daily ? renderCard(toItem(daily), "hero") : loading && <SkeletonBlock className="h-[calc(100dvh-13rem)] min-h-96" />}
        {error && !daily && renderError()}

        {(events.length > 0 || city) && (
          <GigsSection
            thisWeek={thisWeek}
            distances={distances}
            city={city}
            onCity={applyCity}
            coords={coords}
            onCoords={setCoords}
          />
        )}

        {others.slice(0, 2).map((a) => renderCard(toItem(a), "tall"))}

        <TopLive artists={pulse.top} />

        {others.slice(2, 4).map((a) => renderCard(toItem(a), "short"))}

        <NewcomerGrid items={newcomers} onOpen={(opened) => log.discover(opened.artist, "ficha")} />

        <SomeoneWasThere highlight={pulse.review} />

        <LivelyVenues venues={pulse.venues} />

        {/* Se alternan dos tarjetas cortas y dos altas para que el recorrido no sea monótono. */}
        {others.slice(4).map((a, i) => renderCard(toItem(a), i % 4 < 2 ? "tall" : "short"))}

        {error && daily && renderError()}
        {loading && daily && <SkeletonBlock className="aspect-[4/5]" />}
        <div ref={sentinelRef} />

        {!loading && !error && feed.artists.length === 0 && (
          <>
            <EmptyBlock title="Aún no hay artistas aquí" description={city ? "Prueba con otra ciudad o quítala." : undefined} />
            {city && (
              <button type="button" onClick={() => applyCity("")} className={`${EDITORIAL_BTN} min-h-11 w-full`}>
                Ver todas las ciudades
              </button>
            )}
          </>
        )}

        {!loading && !error && !hasMore && feed.artists.length > 0 && (
          <div className="py-4 text-center">
            <p className="font-sans text-lg font-black uppercase text-black">Eso es todo por hoy</p>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className={`${EDITORIAL_BTN} mt-3 min-h-11`}
            >
              Volver arriba
            </button>
          </div>
        )}
      </main>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  )
}
