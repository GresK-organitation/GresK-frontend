import {
  GENRE_LABELS,
  type ArtistDiscoveryDetailResponse,
  type DiscoveryArtistSummaryResponse,
  type MusicGenre,
} from "@/lib/api/discovery"

export function shortDate(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ""
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "short" }).replace(".", "").toUpperCase()
}

/** Motivo corto de la recomendación (`[ POR QUÉ ]`), calculado solo con datos que ya tenemos. */
export function artistReason(artist: DiscoveryArtistSummaryResponse, favoriteGenres: string[]): string {
  const shared = artist.genres.find((g) => favoriteGenres.includes(g))
  if (shared) return `POR TU GÉNERO: ${(GENRE_LABELS[shared as MusicGenre] ?? shared).toUpperCase()}`
  if (artist.greskDemandCount > 0) return "LA COMUNIDAD LO PIDE"
  if (["NO_SPOTIFY", "MICRO", "SMALL"].includes(artist.sizeTier)) return "DESCUBRIMIENTO"
  if (artist.sizeTier === "EMERGING") return "EMERGENTE"
  return "NUEVO EN GRESK"
}

/** Una frase de resumen: lo más relevante y concreto que sepamos del artista. */
export function artistBlurb(
  artist: DiscoveryArtistSummaryResponse,
  detail: ArtistDiscoveryDetailResponse | null,
): string {
  const next = detail?.nextEvent
  if (next) return `Toca el ${shortDate(next.eventDate)} en ${next.venue} (${next.city}).`
  if (artist.hasUpcomingEvents && artist.nextEventDate) {
    return `Próximo concierto${artist.nextEventCity ? ` en ${artist.nextEventCity}` : ""} el ${shortDate(artist.nextEventDate)}.`
  }
  const last = detail?.pastEvents?.find((e) => e.avgOverallRating != null)
  if (last) {
    return `Su último concierto valorado: ${last.avgOverallRating!.toFixed(1)}★ de ${last.reviewCount} ${
      last.reviewCount === 1 ? "reseña" : "reseñas"
    } en ${last.venue}.`
  }
  if (artist.greskDemandCount > 0) {
    return `${artist.greskDemandCount} ${artist.greskDemandCount === 1 ? "persona quiere" : "personas quieren"} verle en directo.`
  }
  const bio = detail?.bio?.trim()
  if (bio) {
    const first = bio.split(/(?<=[.!?])\s/)[0]
    return first.length > 120 ? `${first.slice(0, 117)}…` : first
  }
  return "Aún sin conciertos en GresK: sé de los primeros en descubrirle."
}
