import type { DiscoveryArtistSummaryResponse, SizeTier } from "@/lib/api/discovery"
import { LEVELS, type DepthLevel } from "@/lib/discovery/depth"

/**
 * Artistas ficticios para ver el Descenso completo en local (`/explora?demo=1`, solo fuera de
 * producción): la base de pruebas solo tiene artistas del último nivel.
 */
const NAMES: Record<DepthLevel, string[]> = {
  0: ["Rosalía Nova", "Los Planetas Azules", "C. Tangana Live", "Estopa Sur", "Vetusta Luz"],
  1: ["Cruz Cafuné", "Ginebras Club", "Alizzz Mar", "Hinds Norte", "Dani Fernández"],
  2: ["Marea Roja", "Luna Neón", "Los Delirios", "Eco de Barrio", "Ritmo Caribe"],
  3: ["Nova Kaos", "Synth Wave Project", "Cobra Dulce", "Indie Echoes", "Sótano 13"],
}
const ORIGINS = ["Valencia, España", "Barcelona, España", "Madrid, España", "Sevilla, España", "Bilbao, España"]

export function demoArtists(level: DepthLevel, genres: string[], round: number): DiscoveryArtistSummaryResponse[] {
  const tiers = LEVELS[level].tiers
  const genre = genres[0] ?? "INDIE"
  return NAMES[level].map((name, i) => {
    const tier: SizeTier = tiers[i % tiers.length]
    return {
      artistId: `demo-${level}-${round}-${i}`,
      name: round === 0 ? name : `${name} ${round + 1}`,
      origin: ORIGINS[i % ORIGINS.length],
      genres: [genre],
      imageAssetId: null,
      sizeTier: tier,
      spotifyPopularity: null,
      greskScore: 7.6 - i * 0.4,
      avgRating: 4.5 - i * 0.1,
      greskReviewCount: 3 + i,
      greskDemandCount: i % 2 === 0 ? 12 - i : 0,
      hasUpcomingEvents: i % 3 === 0,
      nextEventDate: i % 3 === 0 ? new Date(Date.now() + (i + 3) * 86_400_000).toISOString() : null,
      nextEventCity: i % 3 === 0 ? "Madrid" : null,
    }
  })
}
