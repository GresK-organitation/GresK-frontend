import { distanceLabel, liveLine, type FeedItem } from "@/components/fan/explora/feed-card"
import { distanceMeters, type Coords } from "@/hooks/use-geolocation"
import { GENRE_LABELS } from "@/lib/api/discovery"
import type { DiscoveryArtistSummaryResponse, MusicGenre } from "@/lib/api/types/discovery"
import type { EventResponse } from "@/lib/api/types/event"

/** Las etiquetas propias mandan sobre los géneros de la lista cerrada. */
function subtitleOf(a: DiscoveryArtistSummaryResponse): string {
  const own = a.styleTags?.slice(0, 2) ?? []
  const style = own.length > 0 ? own : a.genres.slice(0, 2).map((g) => GENRE_LABELS[g as MusicGenre] ?? g)
  return [style.join(" / "), a.city ?? a.origin.split(",")[0]].filter(Boolean).join(" · ")
}

/** Metros hasta cada concierto con ubicación conocida; vacío si no sabemos dónde está la persona. */
export function eventDistances(events: EventResponse[], coords: Coords | null): Map<string, number> {
  const distances = new Map<string, number>()
  if (coords) {
    for (const e of events) {
      if (e.latitude != null && e.longitude != null) {
        distances.set(e.id, distanceMeters(coords, { lat: e.latitude, lng: e.longitude }))
      }
    }
  }
  return distances
}

/** Lo que enseña una tarjeta del recorrido, con el motivo por el que está ahí. */
export function buildFeedItem(a: DiscoveryArtistSummaryResponse, { events, thisWeek, distances, favoriteGenres, newestIds }: {
  events: EventResponse[]
  thisWeek: EventResponse[]
  distances: Map<string, number>
  favoriteGenres: string[]
  newestIds: Set<string>
}): FeedItem {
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
