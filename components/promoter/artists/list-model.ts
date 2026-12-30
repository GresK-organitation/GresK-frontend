import type { ArtistStatus, PromoterArtist } from "@/lib/api/types/artist"
import { FEE_BUCKETS, feeRangeOf, missingFields, originCity, parseFollowers } from "@/lib/promoter/artist-filters"

export const STATUS_META: Record<ArtistStatus, { label: string; className: string }> =
  {
    confirmed: {
      label: "Confirmado",
      className: "border-black bg-black text-white",
    },
    negotiating: {
      label: "Negociando",
      className: "border-black bg-white text-black",
    },
    available: {
      label: "Disponible",
      className: "border-black/50 bg-[#F4F1EA] text-black/70",
    },
    inactive: {
      label: "Inactivo",
      className: "border-black/20 bg-white text-black/60",
    },
  }

const STATUS_ORDER: Record<ArtistStatus, number> = {
  confirmed: 0,
  negotiating: 1,
  available: 2,
  inactive: 3,
}

// ── Orden ────────────────────────────────────────────────────────────────────

export type SortKey = "name" | "status" | "next" | "fee" | "followers" | "events" | "rating"
export type SortDir = "asc" | "desc"
export type ViewMode = "table" | "cards"
export type HiredFilter = "all" | "hired" | "new"

/** Dirección inicial al pulsar una columna: texto A–Z, métricas de mayor a menor. */
export const DEFAULT_DIR: Record<SortKey, SortDir> = {
  name: "asc",
  status: "asc",
  next: "asc",
  fee: "desc",
  followers: "desc",
  events: "desc",
  rating: "desc",
}

/** Valor comparable de una columna; null = sin dato (siempre al final). */
function sortValue(a: PromoterArtist, key: SortKey): string | number | null {
  switch (key) {
    case "name":
      return a.name
    case "status":
      return STATUS_ORDER[a.status]
    case "next":
      return a.nextGig ? Date.parse(a.nextGig.date) : null
    case "fee":
      return feeRangeOf(a)?.min ?? null
    case "followers":
      return a.followers ? parseFollowers(a.followers) : null
    case "events":
      return a.eventsPlayed
    case "rating":
      return a.eventsPlayed > 0 ? a.avgRating : null
  }
}

export function compareArtists(
  a: PromoterArtist,
  b: PromoterArtist,
  key: SortKey,
  dir: SortDir,
) {
  const va = sortValue(a, key)
  const vb = sortValue(b, key)
  if (va === null && vb === null) return a.name.localeCompare(b.name)
  if (va === null) return 1
  if (vb === null) return -1
  const cmp =
    typeof va === "string" && typeof vb === "string"
      ? va.localeCompare(vb)
      : (va as number) - (vb as number)
  const signed = dir === "asc" ? cmp : -cmp
  return signed !== 0 ? signed : a.name.localeCompare(b.name)
}

// ── Filtros ──────────────────────────────────────────────────────────────────

export interface ArtistFilters {
  search: string
  status: ArtistStatus | "all"
  genre: string
  city: string
  fee: string
  hired: HiredFilter
  onlyNextEvent: boolean
  onlyIncomplete: boolean
  onlyPending: boolean
}

export const NO_FILTERS: ArtistFilters = {
  search: "",
  status: "all",
  genre: "",
  city: "",
  fee: "any",
  hired: "all",
  onlyNextEvent: false,
  onlyIncomplete: false,
  onlyPending: false,
}

/** Cuántos filtros hay puestos, contando la búsqueda. */
export function countFilters(f: ArtistFilters): number {
  return (Object.keys(NO_FILTERS) as (keyof ArtistFilters)[]).filter((key) =>
    key === "search" ? f.search.trim() !== "" : f[key] !== NO_FILTERS[key],
  ).length
}

export function matchesFilters(a: PromoterArtist, f: ArtistFilters): boolean {
  const q = f.search.trim().toLowerCase()
  if (q && ![a.name, a.origin, ...a.genres].some((text) => text.toLowerCase().includes(q))) return false
  if (f.status !== "all" && a.status !== f.status) return false
  if (f.genre && !a.genres.includes(f.genre)) return false
  if (f.city && originCity(a.origin) !== f.city) return false
  if (f.fee !== "any") {
    const range = feeRangeOf(a)
    const bucket = FEE_BUCKETS.find((b) => b.id === f.fee) ?? FEE_BUCKETS[0]
    if (!range || !bucket.test(range)) return false
  }
  if (f.hired === "hired" && a.eventsPlayed === 0) return false
  if (f.hired === "new" && a.eventsPlayed > 0) return false
  if (f.onlyNextEvent && !a.nextGig) return false
  if (f.onlyIncomplete && missingFields(a).length === 0) return false
  if (f.onlyPending && (a.pendingDocAlerts ?? 0) + (a.openContracts ?? 0) === 0) return false
  return true
}

// ── Cifras de la cartera ─────────────────────────────────────────────────────

/** Siempre sobre todos los artistas, no sobre el filtro activo. */
export function portfolioKpis(artists: PromoterArtist[]) {
  const ranges = artists.map((a) => feeRangeOf(a)).filter((r): r is { min: number; max: number } => r !== null)
  const mids = ranges.map((r) => (r.min + r.max) / 2)
  const missing = new Map<string, number>()
  let incomplete = 0
  for (const a of artists) {
    const m = missingFields(a)
    if (m.length > 0) incomplete++
    m.forEach((f) => missing.set(f, (missing.get(f) ?? 0) + 1))
  }
  const topMissing = [...missing.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2)
  return {
    total: artists.length,
    active: artists.filter((a) => a.status !== "inactive").length,
    confirmed: artists.filter((a) => a.status === "confirmed").length,
    negotiating: artists.filter((a) => a.status === "negotiating").length,
    avgFee: mids.length ? mids.reduce((x, y) => x + y, 0) / mids.length : null,
    minFee: ranges.length ? Math.min(...ranges.map((r) => r.min)) : null,
    maxFee: ranges.length ? Math.max(...ranges.map((r) => r.max)) : null,
    noFee: artists.length - ranges.length,
    incomplete,
    incompleteHint: topMissing.map(([f, n]) => `${n} sin ${f}`).join(" · "),
  }
}
