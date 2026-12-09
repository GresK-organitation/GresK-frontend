import type { SizeTier } from "@/lib/api/discovery"

/**
 * Niveles del Descenso. Salen de `SizeTier` (el backend lo calcula a partir de la popularidad
 * en Spotify); este archivo es el único sitio donde se decide qué tier cae en qué nivel.
 */
export type DepthLevel = 0 | 1 | 2 | 3

export const MAX_LEVEL: DepthLevel = 3

export interface LevelInfo {
  level: DepthLevel
  name: string
  /** Frase corta bajo el título. */
  hint: string
  tiers: SizeTier[]
  /** Variables de color de la pantalla (el fondo se oscurece al bajar). */
  bg: string
  fg: string
  card: string
  line: string
  muted: string
}

export const LEVELS: LevelInfo[] = [
  {
    level: 0,
    name: "Superficie",
    hint: "Lo que ya suena en todas partes",
    tiers: ["ESTABLISHED"],
    bg: "#F4F1EA",
    fg: "#0b0b0b",
    card: "#ffffff",
    line: "#0b0b0b",
    muted: "rgba(11,11,11,0.55)",
  },
  {
    level: 1,
    name: "En ascenso",
    hint: "Crecen rápido, aún son de pocos",
    tiers: ["GROWING"],
    bg: "#E3DFD3",
    fg: "#0b0b0b",
    card: "#F4F1EA",
    line: "#0b0b0b",
    muted: "rgba(11,11,11,0.55)",
  },
  {
    level: 2,
    name: "Emergentes",
    hint: "Entre miles y decenas de miles de oyentes",
    tiers: ["EMERGING"],
    bg: "#3a3a37",
    fg: "#ffffff",
    card: "#1c1c1b",
    line: "rgba(255,255,255,0.6)",
    muted: "rgba(255,255,255,0.6)",
  },
  {
    level: 3,
    name: "Subsuelo",
    hint: "Casi nadie los ha oído todavía",
    tiers: ["SMALL", "MICRO", "NO_SPOTIFY"],
    bg: "#0b0b0b",
    fg: "#ffffff",
    card: "#161616",
    line: "rgba(255,255,255,0.55)",
    muted: "rgba(255,255,255,0.6)",
  },
]

export const TIER_RANK: Record<SizeTier, number> = {
  NO_SPOTIFY: 0,
  MICRO: 1,
  SMALL: 2,
  EMERGING: 3,
  GROWING: 4,
  ESTABLISHED: 5,
}

export function levelOfTier(tier: SizeTier): DepthLevel {
  return (LEVELS.find((l) => l.tiers.includes(tier))?.level ?? 3) as DepthLevel
}

export function parseLevel(value: string | null): DepthLevel | null {
  const n = Number(value)
  return value !== null && Number.isInteger(n) && n >= 0 && n <= MAX_LEVEL ? (n as DepthLevel) : null
}

export function levelVars(level: LevelInfo): React.CSSProperties {
  return {
    "--d-bg": level.bg,
    "--d-fg": level.fg,
    "--d-card": level.card,
    "--d-line": level.line,
    "--d-muted": level.muted,
  } as React.CSSProperties
}
