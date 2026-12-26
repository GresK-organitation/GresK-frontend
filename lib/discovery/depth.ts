import type { SizeTier } from "@/lib/api/types/discovery"

/** Profundidad de un artista: de 0 (suena en todas partes) a 3 (casi nadie lo ha oído). */
export type DepthLevel = 0 | 1 | 2 | 3

/** El backend calcula el `SizeTier` a partir de la popularidad en Spotify. */
const LEVEL_OF_TIER: Record<SizeTier, DepthLevel> = {
  ESTABLISHED: 0,
  GROWING: 1,
  EMERGING: 2,
  SMALL: 3,
  MICRO: 3,
  NO_SPOTIFY: 3,
}

export function levelOfTier(tier: SizeTier): DepthLevel {
  return LEVEL_OF_TIER[tier] ?? 3
}
