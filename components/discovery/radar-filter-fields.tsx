"use client"

import { Pill } from "@/components/discovery/filter-pill"
import {
  GENRE_LABELS,
  SIZE_TIER_LABELS,
  NEARBY_DATE_RANGE_LABELS,
  NEARBY_RADIUS_OPTIONS,
  type NearbyArtistFilters,
  type MusicGenre,
  type SizeTier,
  type NearbyDateRange,
} from "@/lib/api/discovery"

const SIZE_TIERS: SizeTier[] = ["NO_SPOTIFY", "MICRO", "SMALL", "EMERGING", "GROWING", "ESTABLISHED"]
const GENRES: MusicGenre[] = [
  "ROCK", "POP", "TECHNO", "REGGAETON", "HIP_HOP", "HOUSE", "INDIE", "METAL",
  "TRAP", "JAZZ", "CLASSICAL", "FLAMENCO", "R_AND_B", "PUNK", "LATIN_JAZZ", "ELECTRONIC",
]
const DATE_RANGES: NearbyDateRange[] = ["TODAY", "THIS_WEEKEND", "THIS_WEEK"]

export type LocationlessFilters = Omit<NearbyArtistFilters, "lat" | "lng">

function formatRadius(m: number): string {
  return m >= 1000 ? `${m / 1000} km` : `${m} m`
}

export function countActiveRadarFilters(filters: LocationlessFilters): number {
  return (
    (filters.listenerTiers?.length ?? 0) +
    (filters.genres?.length ?? 0) +
    (filters.dateRange && filters.dateRange !== "THIS_WEEK" ? 1 : 0) +
    (filters.maxPriceEur != null ? 1 : 0)
  )
}

export function RadarFilterFields({
  filters,
  onChange,
}: {
  filters: LocationlessFilters
  onChange: (filters: LocationlessFilters) => void
}) {
  function toggleInList<T extends string>(list: T[] | undefined, value: T): T[] {
    const current = list ?? []
    return current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
  }

  return (
    <div className="space-y-3">
      {/* Radio */}
      <div>
        <span className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">Radio</span>
        <div className="flex flex-wrap gap-1.5">
          {NEARBY_RADIUS_OPTIONS.map((r) => (
            <Pill key={r} active={(filters.radiusMeters ?? 3000) === r} onClick={() => onChange({ ...filters, radiusMeters: r })}>
              {formatRadius(r)}
            </Pill>
          ))}
        </div>
      </div>

      {/* Oyentes */}
      <div>
        <span className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">Oyentes</span>
        <div className="flex flex-wrap gap-1.5">
          {SIZE_TIERS.map((tier) => (
            <Pill
              key={tier}
              active={(filters.listenerTiers ?? []).includes(tier)}
              onClick={() => onChange({ ...filters, listenerTiers: toggleInList(filters.listenerTiers, tier) })}
            >
              {SIZE_TIER_LABELS[tier]}
            </Pill>
          ))}
        </div>
      </div>

      {/* Género */}
      <div>
        <span className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">Género</span>
        <div className="flex flex-wrap gap-1.5">
          {GENRES.map((genre) => (
            <Pill
              key={genre}
              active={(filters.genres ?? []).includes(genre)}
              onClick={() => onChange({ ...filters, genres: toggleInList(filters.genres, genre) })}
            >
              {GENRE_LABELS[genre]}
            </Pill>
          ))}
        </div>
      </div>

      {/* Fecha */}
      <div>
        <span className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">Fecha</span>
        <div className="flex flex-wrap gap-1.5">
          {DATE_RANGES.map((dr) => (
            <Pill key={dr} active={(filters.dateRange ?? "THIS_WEEK") === dr} onClick={() => onChange({ ...filters, dateRange: dr })}>
              {NEARBY_DATE_RANGE_LABELS[dr]}
            </Pill>
          ))}
        </div>
      </div>

      {/* Precio máximo */}
      <div className="flex flex-wrap items-center gap-2 border-t border-black pt-3">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">Precio máx.:</span>
        <input
          type="number"
          min={0}
          value={filters.maxPriceEur ?? ""}
          onChange={(e) =>
            onChange({ ...filters, maxPriceEur: e.target.value === "" ? undefined : Number(e.target.value) })
          }
          placeholder="Sin límite"
          className="w-28 border border-black bg-white px-3 py-1.5 font-mono text-xs text-black outline-none placeholder:text-black/40 focus:bg-[#F4F1EA]"
        />
        <span className="font-mono text-xs font-bold text-black/50">€</span>
      </div>
    </div>
  )
}
