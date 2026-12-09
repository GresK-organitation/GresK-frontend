import { nightIndex } from "../utils/night.ts"

/**
 * "Tu Cartel": agrega el historial del usuario (entradas de eventos pasados, diario y
 * descubrimientos del Descenso) en la jerarquía de un cartel de festival. Lógica pura y
 * sin dependencias de React ni de la API para poder testearla con `node --test`.
 */

// ── Entrada ──────────────────────────────────────────────────────────────────

export interface PosterShow {
  eventId: string
  /** Instante del evento (ms desde epoch). */
  ts: number
  venue?: string | null
  city?: string | null
  artists: { id: string; name: string }[]
  /** Valoración global del usuario (1–5) si ya valoró el evento. */
  rating?: number | null
}

export interface PosterJournalEntry {
  ts: number
  artistId?: string | null
  artistName?: string | null
  venue?: string | null
  city?: string | null
}

export interface PosterDiscovery {
  artistId: string
  /** ISO del momento en que lo descubriste. */
  at: string
}

export interface PosterInput {
  shows: PosterShow[]
  journal?: PosterJournalEntry[]
  discoveries?: PosterDiscovery[]
  genres?: string[]
  /** Ignora lo posterior a este instante. Por defecto, sin límite. */
  now?: number
}

// ── Salida ───────────────────────────────────────────────────────────────────

export interface PosterArtist {
  key: string
  name: string
  /** Noches distintas en las que lo viste. */
  count: number
  /** Media de tus valoraciones de los eventos donde tocó; null si ninguna. */
  avgRating: number | null
  lastSeen: number
  /** Lo descubriste en El Descenso. */
  discovered: boolean
  /** Lo descubriste ANTES de verlo por primera vez (sello `LO VISTE ANTES`). */
  early: boolean
}

export interface PosterNight {
  /** Índice de noche (ver `nightIndex`). */
  night: number
  /** Esa noche viste a un artista que habías descubierto antes. */
  discovery: boolean
}

export interface PosterPlace {
  name: string
  count: number
}

export interface Poster {
  headliners: PosterArtist[]
  support: PosterArtist[]
  small: PosterArtist[]
  genres: string[]
  venues: PosterPlace[]
  cities: PosterPlace[]
  nights: PosterNight[]
  totals: { artists: number; nights: number; venues: number; early: number }
  /** Sin ningún artista que mostrar → la UI pinta el cartel "en blanco". */
  empty: boolean
}

export const HEADLINERS = 3
export const SUPPORT = 8
export const SMALL_MAX = 24
const TOP_PLACES = 3

// ── Helpers ──────────────────────────────────────────────────────────────────

function normalize(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

function topPlaces(counts: Map<string, { name: string; count: number }>): PosterPlace[] {
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"))
    .slice(0, TOP_PLACES)
}

function countPlace(map: Map<string, { name: string; count: number }>, raw: string | null | undefined) {
  const name = raw?.trim()
  if (!name) return
  const key = normalize(name)
  if (!key) return
  const cur = map.get(key)
  if (cur) cur.count++
  else map.set(key, { name, count: 1 })
}

interface Acc {
  key: string
  name: string
  nights: Set<number>
  ratings: number[]
  lastSeen: number
  firstSeen: number
  seenOnNight: Map<number, number>
}

// ── Cálculo ──────────────────────────────────────────────────────────────────

export function buildPoster(input: PosterInput): Poster {
  const { now = Infinity, genres = [] } = input
  const shows = input.shows.filter((s) => s.ts <= now)
  const journal = (input.journal ?? []).filter((j) => j.ts <= now)

  const acc = new Map<string, Acc>()
  const keyByName = new Map<string, string>() // nombre normalizado → clave del artista
  const venues = new Map<string, { name: string; count: number }>()
  const cities = new Map<string, { name: string; count: number }>()
  const allNights = new Set<number>()

  function touch(key: string, name: string, ts: number, rating: number | null | undefined): void {
    const night = nightIndex(ts)
    allNights.add(night)
    let a = acc.get(key)
    if (!a) {
      a = { key, name, nights: new Set(), ratings: [], lastSeen: ts, firstSeen: ts, seenOnNight: new Map() }
      acc.set(key, a)
    }
    // Si el artista ya salió en esa noche (mismo evento + diario), cuenta una sola vez.
    if (!a.nights.has(night)) {
      a.nights.add(night)
      if (rating != null && rating > 0) a.ratings.push(rating)
    }
    a.lastSeen = Math.max(a.lastSeen, ts)
    a.firstSeen = Math.min(a.firstSeen, ts)
    a.seenOnNight.set(night, ts)
  }

  // 1) Entradas: tienen id fiable → fijan las claves.
  for (const show of shows) {
    countPlace(venues, show.venue)
    countPlace(cities, show.city)
    allNights.add(nightIndex(show.ts))
    const seen = new Set<string>()
    for (const artist of show.artists) {
      const name = artist.name?.trim()
      if (!artist.id || !name || seen.has(artist.id)) continue
      seen.add(artist.id)
      const key = `id:${artist.id}`
      keyByName.set(normalize(name), key)
      touch(key, name, show.ts, show.rating)
    }
  }

  // 2) Diario: se une por id o, si no, por nombre a un artista ya conocido.
  for (const entry of journal) {
    countPlace(venues, entry.venue)
    countPlace(cities, entry.city)
    allNights.add(nightIndex(entry.ts))
    const name = entry.artistName?.trim()
    if (!name && !entry.artistId) continue
    const byId = entry.artistId ? `id:${entry.artistId}` : null
    const norm = name ? normalize(name) : ""
    const key = byId ?? keyByName.get(norm) ?? (norm ? `n:${norm}` : null)
    if (!key) continue
    if (norm) keyByName.set(norm, key)
    touch(key, name ?? acc.get(key)?.name ?? "", entry.ts, null)
  }

  // 3) Descubrimientos: ¿lo descubriste antes de verlo?
  const discoveredAt = new Map<string, number>()
  for (const d of input.discoveries ?? []) {
    const t = Date.parse(d.at)
    if (!Number.isNaN(t)) discoveredAt.set(`id:${d.artistId}`, t)
  }

  const artists: PosterArtist[] = [...acc.values()]
    .filter((a) => a.name)
    .map((a) => {
      const at = discoveredAt.get(a.key)
      return {
        key: a.key,
        name: a.name,
        count: a.nights.size,
        avgRating: a.ratings.length ? a.ratings.reduce((s, r) => s + r, 0) / a.ratings.length : null,
        lastSeen: a.lastSeen,
        discovered: at != null,
        early: at != null && at < a.firstSeen,
      }
    })
    .sort(
      (a, b) =>
        b.count - a.count ||
        (b.avgRating ?? -1) - (a.avgRating ?? -1) ||
        b.lastSeen - a.lastSeen ||
        a.name.localeCompare(b.name, "es"),
    )

  const nights: PosterNight[] = [...allNights]
    .sort((a, b) => a - b)
    .map((night) => ({
      night,
      discovery: [...acc.values()].some((a) => {
        const at = discoveredAt.get(a.key)
        const seen = a.seenOnNight.get(night)
        return at != null && seen != null && at < seen
      }),
    }))

  return {
    headliners: artists.slice(0, HEADLINERS),
    support: artists.slice(HEADLINERS, HEADLINERS + SUPPORT),
    small: artists.slice(HEADLINERS + SUPPORT, HEADLINERS + SUPPORT + SMALL_MAX),
    genres,
    venues: topPlaces(venues),
    cities: topPlaces(cities),
    nights,
    totals: {
      artists: artists.length,
      nights: nights.length,
      venues: venues.size,
      early: artists.filter((a) => a.early).length,
    },
    empty: artists.length === 0,
  }
}
