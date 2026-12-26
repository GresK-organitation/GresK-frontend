"use client"

import { Pill } from "@/components/fan/discovery/filter-pill"
import { GENRE_LABELS, SIZE_TIER_LABELS } from "@/lib/api/discovery"
import type { DiscoveryArtistFilters, MusicGenre, SizeTier, LiveFilter } from "@/lib/api/types/discovery"

const SIZE_TIERS: SizeTier[] = ["NO_SPOTIFY", "MICRO", "SMALL", "EMERGING", "GROWING", "ESTABLISHED"]
const GENRES: MusicGenre[] = [
  "ROCK", "POP", "TECHNO", "REGGAETON", "HIP_HOP", "HOUSE", "INDIE", "METAL",
  "TRAP", "JAZZ", "CLASSICAL", "FLAMENCO", "R_AND_B", "PUNK", "LATIN_JAZZ", "ELECTRONIC",
]
const LIVE_FILTERS: { value: LiveFilter; label: string }[] = [
  { value: "THIS_WEEK", label: "Esta semana" },
  { value: "THIS_MONTH", label: "Este mes" },
  { value: "IN_MY_CITY", label: "En mi ciudad" },
  { value: "EVER", label: "Cualquier momento" },
]

export function FilterBarAdvancedFields({
  filters,
  onChange,
}: {
  filters: DiscoveryArtistFilters
  onChange: (filters: DiscoveryArtistFilters) => void
}) {
  function toggleInList<T extends string>(list: T[] | undefined, value: T): T[] {
    const current = list ?? []
    return current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
  }

  return (
    <div className="space-y-3">
      {/* Tamaño */}
      <div className="flex flex-wrap gap-1.5">
        {SIZE_TIERS.map((tier) => (
          <Pill
            key={tier}
            active={(filters.sizeTiers ?? []).includes(tier)}
            onClick={() => onChange({ ...filters, sizeTiers: toggleInList(filters.sizeTiers, tier), page: 0 })}
          >
            {SIZE_TIER_LABELS[tier]}
          </Pill>
        ))}
      </div>

      {/* Excluir géneros */}
      <div>
        <span className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
          Excluir géneros
        </span>
        <div className="flex flex-wrap gap-1.5">
          {GENRES.map((genre) => (
            <Pill
              key={`exclude-${genre}`}
              active={(filters.excludeGenres ?? []).includes(genre)}
              onClick={() =>
                onChange({ ...filters, excludeGenres: toggleInList(filters.excludeGenres, genre), page: 0 })
              }
            >
              {GENRE_LABELS[genre]}
            </Pill>
          ))}
        </div>
      </div>

      {/* Ciudad / país */}
      <div className="flex flex-wrap gap-2">
        <input
          aria-label="Ciudad"
          type="text"
          value={filters.city ?? ""}
          onChange={(e) => onChange({ ...filters, city: e.target.value, page: 0 })}
          placeholder="Ciudad…"
          className="min-w-[140px] flex-1 border border-black bg-white px-3 py-1.5 font-mono text-xs text-black outline-none placeholder:text-black/60 focus:bg-[#F4F1EA]"
        />
        <input
          aria-label="País"
          type="text"
          value={filters.country ?? ""}
          onChange={(e) => onChange({ ...filters, country: e.target.value, page: 0 })}
          placeholder="País…"
          className="min-w-[140px] flex-1 border border-black bg-white px-3 py-1.5 font-mono text-xs text-black outline-none placeholder:text-black/60 focus:bg-[#F4F1EA]"
        />
      </div>

      {/* Actividad en vivo */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">En directo:</span>
        {LIVE_FILTERS.map((lf) => (
          <Pill
            key={lf.value}
            active={filters.liveFilter === lf.value}
            onClick={() =>
              onChange({ ...filters, liveFilter: filters.liveFilter === lf.value ? undefined : lf.value, page: 0 })
            }
          >
            {lf.label}
          </Pill>
        ))}
        {filters.liveFilter === "IN_MY_CITY" && (
          <input
            aria-label="Tu ciudad"
            type="text"
            value={filters.myCity ?? ""}
            onChange={(e) => onChange({ ...filters, myCity: e.target.value, page: 0 })}
            placeholder="Tu ciudad…"
            className="border border-black bg-white px-3 py-1.5 font-mono text-xs text-black outline-none placeholder:text-black/60 focus:bg-[#F4F1EA]"
          />
        )}
      </div>

      {/* Booleanos */}
      <div className="flex flex-wrap gap-1.5">
        <Pill
          active={!!filters.onlyWithReviews}
          onClick={() => onChange({ ...filters, onlyWithReviews: !filters.onlyWithReviews, page: 0 })}
        >
          Con reseñas
        </Pill>
        <Pill
          active={!!filters.onlyNewOnPlatform}
          onClick={() => onChange({ ...filters, onlyNewOnPlatform: !filters.onlyNewOnPlatform, page: 0 })}
        >
          Nuevos en GresK
        </Pill>
        <Pill
          active={!!filters.onlyWithMusicBrainz}
          onClick={() => onChange({ ...filters, onlyWithMusicBrainz: !filters.onlyWithMusicBrainz, page: 0 })}
        >
          Con perfil calculado
        </Pill>
      </div>
    </div>
  )
}

export function countAdvancedFilters(filters: DiscoveryArtistFilters): number {
  return (
    (filters.sizeTiers?.length ?? 0) +
    (filters.excludeGenres?.length ?? 0) +
    (filters.city ? 1 : 0) +
    (filters.country ? 1 : 0) +
    (filters.liveFilter ? 1 : 0) +
    (filters.onlyWithReviews ? 1 : 0) +
    (filters.onlyNewOnPlatform ? 1 : 0) +
    (filters.onlyWithMusicBrainz ? 1 : 0)
  )
}
