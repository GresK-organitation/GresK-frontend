"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { Search } from "lucide-react"
import { AuthModal } from "@/components/auth/auth-modal"
import { Navbar } from "@/components/dashboard/navbar"
import { distanceLabel, FeedCard, liveLine, type FeedItem } from "@/components/explora/feed-card"
import { LivelyVenues, SomeoneWasThere, TopLive, usePulse } from "@/components/explora/pulse"
import { NewcomerGrid, PosterShelf, ShelfTitle } from "@/components/explora/shelves"
import { useArtistPages, useUpcomingEvents } from "@/components/explora/use-explora-data"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_INPUT, EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import { useDiscoveryLog } from "@/hooks/use-discovery-log"
import { distanceMeters, useGeolocation, type Coords } from "@/hooks/use-geolocation"
import { useAuth } from "@/lib/auth-context"
import { usePlayer } from "@/lib/player-context"
import { GENRE_LABELS, type DiscoveryArtistSummaryResponse, type MusicGenre } from "@/lib/api/discovery"

const CITY_KEY = "gresk_explora_city"
const DAY_MS = 24 * 60 * 60 * 1000
const MAP_RADIUS = 5000

// La ciudad y la posición sobreviven a la visita a una ficha.
let cachedCity = ""
let savedScroll = 0

// Mapbox pesa mucho: solo se descarga si el usuario abre el mapa.
const RadarMap = dynamic(() => import("@/components/discovery/radar-map").then((m) => m.RadarMap), {
  ssr: false,
  loading: () => <SkeletonBlock className="h-72" />,
})

/** Las etiquetas propias mandan sobre los géneros de la lista cerrada. */
function subtitleOf(a: DiscoveryArtistSummaryResponse): string {
  const own = a.styleTags?.slice(0, 2) ?? []
  const style = own.length > 0 ? own : a.genres.slice(0, 2).map((g) => GENRE_LABELS[g as MusicGenre] ?? g)
  return [style.join(" / "), a.city ?? a.origin.split(",")[0]].filter(Boolean).join(" · ")
}

/** Pide la ubicación; solo se monta cuando el usuario toca el botón. */
function Locator({ onResult }: { onResult: (coords: Coords | null) => void }) {
  const { coords, denied } = useGeolocation()
  useEffect(() => {
    if (coords) onResult(denied ? null : coords)
  }, [coords, denied, onResult])
  return null
}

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
  const [city, setCity] = useState(cachedCity)
  const [cityDraft, setCityDraft] = useState(cachedCity)
  const [cityOpen, setCityOpen] = useState(false)
  const player = usePlayer()
  const [authOpen, setAuthOpen] = useState(false)
  const [locating, setLocating] = useState(false)
  const [coords, setCoords] = useState<Coords | null>(null)
  const [locationDenied, setLocationDenied] = useState(false)
  const [showMap, setShowMap] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [today] = useState(() => Math.floor(Date.now() / DAY_MS))
  const sentinelRef = useRef<HTMLDivElement>(null)
  const restoredRef = useRef(false)

  // La ciudad solo existe en el navegador: se restaura tras montar.
  useEffect(() => {
    try {
      cachedCity = localStorage.getItem(CITY_KEY) ?? ""
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCity(cachedCity)
      setCityDraft(cachedCity)
    } catch {
      // sin almacenamiento: se explora sin ciudad
    }
  }, [])

  function applyCity(next: string) {
    const value = next.trim()
    cachedCity = value
    savedScroll = 0
    setCity(value)
    setCityDraft(value)
    setCityOpen(false)
    try {
      localStorage.setItem(CITY_KEY, value)
    } catch {
      // la preferencia dura solo la sesión
    }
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

  const onLocated = useCallback((result: Coords | null) => {
    setCoords(result)
    setLocationDenied(!result)
  }, [])

  // Conciertos de la semana en la ciudad elegida; con ubicación, del más cercano al más lejano.
  const distances = new Map<string, number>()
  if (coords) {
    for (const e of events) {
      if (e.latitude != null && e.longitude != null) {
        distances.set(e.id, distanceMeters(coords, { lat: e.latitude, lng: e.longitude }))
      }
    }
  }
  const gigs = thisWeek.filter((e) => !city || e.city?.toLowerCase().includes(city.toLowerCase()))
  if (coords) gigs.sort((a, b) => (distances.get(a.id) ?? Infinity) - (distances.get(b.id) ?? Infinity))
  const shownGigs = gigs.slice(0, 10)
  const mapEvents = shownGigs
    .filter((e) => e.latitude != null && e.longitude != null)
    .map((e) => ({ id: e.id, title: e.title, latitude: e.latitude!, longitude: e.longitude! }))
  const mapCenter = coords ?? (mapEvents[0] ? { lat: mapEvents[0].latitude, lng: mapEvents[0].longitude } : null)

  const newestIds = new Set(newest.artists.slice(0, 4).map((a) => a.artistId))

  function toItem(a: DiscoveryArtistSummaryResponse): FeedItem {
    const next = events.find((e) => e.artists?.some((x) => x.id === a.artistId))
    const soon = next && thisWeek.some((e) => e.id === next.id)
    const meters = next ? distances.get(next.id) : undefined
    const shared = a.genres.find((g) => favoriteGenres.includes(g))
    const reason =
      soon && meters != null
        ? `Toca a ${distanceLabel(meters)}`
        : soon
          ? "Toca esta semana"
          : shared
            ? `Por tu género: ${GENRE_LABELS[shared as MusicGenre] ?? shared}`
            : a.greskReviewCount > 0 && a.avgRating >= 4
              ? "Gusta a quien le ha visto"
              : newestIds.has(a.artistId)
                ? "Nuevo en GresK"
                : a.greskDemandCount > 0
                  ? "La gente lo pide"
                  : "Por descubrir"
    return {
      artistId: a.artistId,
      name: a.name,
      artist: a,
      subtitle: subtitleOf(a),
      soundsLike: a.soundsLike,
      spotifyUrl: a.spotifyUrl,
      image: a.imageAssetId ?? a.spotifyImageUrl ?? next?.coverImageUrl ?? null,
      live: next ? liveLine(next.eventDate, next.place) : null,
      reason,
    }
  }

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

  const link = "min-h-11 font-mono text-[11px] font-bold uppercase tracking-wider text-black underline underline-offset-4"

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
          <section aria-label="Conciertos de la semana">
            <ShelfTitle>{coords || city ? "Tocan cerca esta semana" : "Tocan esta semana"}</ShelfTitle>
            <div className="mb-2 flex flex-wrap items-center gap-x-4">
              <button type="button" onClick={() => setCityOpen((o) => !o)} aria-expanded={cityOpen} className={link}>
                {city ? `En ${city}` : "Cualquier ciudad"} · cambiar
              </button>
              {!coords && (
                <button type="button" onClick={() => setLocating(true)} disabled={locating} className={link}>
                  {locationDenied ? "Ubicación no disponible" : locating ? "Buscando…" : "Usar mi ubicación"}
                </button>
              )}
              {mapCenter && mapEvents.length > 0 && (
                <button type="button" onClick={() => setShowMap((v) => !v)} aria-expanded={showMap} className={link}>
                  {showMap ? "Ocultar mapa" : "Mapa"}
                </button>
              )}
            </div>
            {locating && !coords && !locationDenied && <Locator onResult={onLocated} />}

            {cityOpen && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  applyCity(cityDraft)
                }}
                className="mb-3 flex gap-2"
              >
                <input
                  autoFocus
                  value={cityDraft}
                  onChange={(e) => setCityDraft(e.target.value)}
                  placeholder="Escribe una ciudad"
                  aria-label="Ciudad"
                  className={EDITORIAL_INPUT}
                />
                <button type="submit" className={`${EDITORIAL_BTN_INVERSE} shrink-0`}>
                  Ver
                </button>
                {city && (
                  <button type="button" onClick={() => applyCity("")} className={`${EDITORIAL_BTN} shrink-0`}>
                    Quitar
                  </button>
                )}
              </form>
            )}

            {showMap && mapCenter && (
              <div className="mb-3 h-72 overflow-hidden border border-black">
                <RadarMap
                  latitude={mapCenter.lat}
                  longitude={mapCenter.lng}
                  radiusMeters={MAP_RADIUS}
                  events={mapEvents}
                  selectedEventId={selectedEventId}
                  onSelectEvent={setSelectedEventId}
                />
              </div>
            )}

            {shownGigs.length > 0 ? (
              <PosterShelf events={shownGigs} distances={distances} />
            ) : (
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-black/65">
                Nadie toca aquí esta semana
              </p>
            )}
          </section>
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
