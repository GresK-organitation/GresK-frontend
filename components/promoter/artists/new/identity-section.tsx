"use client"

import { Plus, Check, MapPin, Music2 } from "lucide-react"
import type { ArtistDraft, UpdateDraft } from "./draft"
import { CITIES, GENRES } from "./options"
import { Label, SectionCard } from "./section-card"
import { PhotoField } from "./photo-field"
import { SpotifySearch } from "./spotify-search"

export function IdentitySection({
  draft, update, complete,
}: {
  draft: ArtistDraft
  update: UpdateDraft
  complete: boolean
}) {
  const isLinked = draft.spotifyArtistId !== ""

  const toggleGenre = (value: string) =>
    update("genres", draft.genres.includes(value)
      ? draft.genres.filter((x) => x !== value)
      : [...draft.genres, value])

  return (
    <SectionCard
      title="Identidad"
      subtitle="Búscalo en Spotify o rellena los datos a mano"
      icon={Music2}
      complete={complete}
    >
      <SpotifySearch draft={draft} update={update} />

      {/* Separador */}
      <div className="mt-8 flex items-center gap-3">
        <span className="h-px flex-1 bg-black/20" />
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
          {isLinked ? "Ajusta si es necesario" : "o rellena manualmente"}
        </span>
        <span className="h-px flex-1 bg-black/20" />
      </div>

      {/* Nombre + origen */}
      <div className="mt-6 space-y-4">
        <label className="block">
          <Label>Nombre artístico</Label>
          <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
            <input
              type="text"
              value={draft.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="Ej: Noa Vidal"
              maxLength={60}
              className="w-full bg-transparent font-sans text-lg font-black uppercase text-black outline-none placeholder:text-black/55"
            />
          </div>
        </label>
        <label className="block">
          <Label>Ciudad / Origen</Label>
          <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-black/60" />
              <select
                value={draft.origin}
                onChange={(e) => update("origin", e.target.value)}
                className="flex-1 bg-transparent font-mono text-sm text-black outline-none"
              >
                <option value="" disabled>Selecciona una ciudad…</option>
                {(draft.origin && !CITIES.includes(draft.origin) ? [draft.origin, ...CITIES] : CITIES).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </label>
      </div>

      <PhotoField draft={draft} update={update} />

      {/* Géneros */}
      <div className="mt-8">
        <div className="mb-2 flex items-center justify-between">
          <Label>Géneros musicales</Label>
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            {draft.genres.length} seleccionados
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {GENRES.map(({ label, value }) => {
            const sel = draft.genres.includes(value)
            return (
              <button
                key={value}
                onClick={() => toggleGenre(value)}
                className={`flex items-center justify-between border px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-widest transition-colors ${
                  sel
                    ? "border-black bg-black text-white"
                    : "border-black bg-white text-black hover:bg-black hover:text-white"
                }`}
              >
                <span>{label}</span>
                {sel ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </button>
            )
          })}
        </div>
      </div>
    </SectionCard>
  )
}
