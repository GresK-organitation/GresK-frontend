"use client"

import Image from "next/image"
import { useState } from "react"
import { searchSpotifyArtists } from "@/lib/api/artist"
import type { SpotifyArtistSuggestion } from "@/lib/api/types/artist"
import { Check, Users, Music2, X, Search, Star } from "lucide-react"
import type { ArtistDraft, UpdateDraft } from "./draft"
import { mapSpotifyGenres } from "./options"
import { Label } from "./section-card"

/** Busca al artista en Spotify y rellena nombre, géneros y foto con lo que encuentra. */
export function SpotifySearch({ draft, update }: { draft: ArtistDraft; update: UpdateDraft }) {
  const [spotifyQuery, setSpotifyQuery] = useState("")
  const [spotifyResults, setSpotifyResults] = useState<SpotifyArtistSuggestion[]>([])
  const [spotifyLoading, setSpotifyLoading] = useState(false)
  const [spotifyError, setSpotifyError] = useState<string | null>(null)

  const isLinked = draft.spotifyArtistId !== ""

  async function handleSpotifySearch() {
    const q = spotifyQuery.trim()
    if (!q) return
    setSpotifyLoading(true)
    setSpotifyError(null)
    setSpotifyResults([])
    try {
      const results = await searchSpotifyArtists(q)
      setSpotifyResults(results)
      if (results.length === 0) setSpotifyError("Sin resultados en Spotify.")
    } catch {
      setSpotifyError("Error al conectar con Spotify. Inténtalo de nuevo.")
    } finally {
      setSpotifyLoading(false)
    }
  }

  function handleSpotifySelect(s: SpotifyArtistSuggestion) {
    update("spotifyArtistId", s.spotifyArtistId)
    update("spotifyName", s.name)
    update("spotifyImageUrl", s.imageUrl ?? "")
    update("spotifyGenres", s.genres)
    // Auto-relleno: nombre (si vacío) y géneros mapeados
    if (!draft.name.trim()) update("name", s.name)
    const mapped = mapSpotifyGenres(s.genres)
    if (mapped.length > 0) update("genres", mapped)
    // Imagen: usar la de Spotify como preview si no hay fichero propio
    if (!draft.imageFile && !draft.savedPhoto && s.imageUrl) update("imagePreview", s.imageUrl)
    setSpotifyResults([])
    setSpotifyQuery("")
  }

  function handleSpotifyUnlink() {
    update("spotifyArtistId", "")
    update("spotifyName", "")
    update("spotifyImageUrl", "")
    update("spotifyGenres", [])
    // Si el preview viene de Spotify (no hay File), limpiarlo también
    if (!draft.imageFile) update("imagePreview", draft.savedPhoto)
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <Label>Buscar en Spotify</Label>
        {isLinked && (
          <span className="bg-black px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-widest text-white">
            Vinculado
          </span>
        )}
      </div>

      {isLinked ? (
        <div className="overflow-hidden border border-black bg-white">
          <div className="flex items-center gap-4 p-4">
            {draft.spotifyImageUrl ? (
              <Image
                src={draft.spotifyImageUrl}
                alt={draft.spotifyName}
                width={56}
                height={56}
                className="h-14 w-14 shrink-0 object-cover grayscale"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-black bg-[#F4F1EA]">
                <Music2 className="h-6 w-6 text-black/60" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-sans text-sm font-black uppercase tracking-tight text-black">{draft.spotifyName}</p>
              {draft.spotifyGenres.length > 0 && (
                <p className="mt-0.5 truncate font-mono text-[11px] text-black/60">
                  {draft.spotifyGenres.slice(0, 3).join(" · ")}
                </p>
              )}
              <p className="mt-1 font-mono text-[11px] text-black/65">
                Sus oyentes y su foto salen de este perfil
              </p>
            </div>
            <button
              aria-label="Desvincular de Spotify"
              onClick={handleSpotifyUnlink}
              className="flex h-8 w-8 shrink-0 items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
              title="Desvincular"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div>
          <div className="flex gap-2">
            <div className="flex flex-1 items-center gap-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
              <Search className="h-4 w-4 shrink-0 text-black/60" />
              <input
                aria-label="Nombre del artista en Spotify"
                type="text"
                value={spotifyQuery}
                onChange={(e) => setSpotifyQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleSpotifySearch() } }}
                placeholder="Nombre del artista en Spotify…"
                className="flex-1 bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/55"
              />
            </div>
            <button
              onClick={handleSpotifySearch}
              disabled={!spotifyQuery.trim() || spotifyLoading}
              className="flex h-14 shrink-0 items-center justify-center border border-black bg-black px-5 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:border-black/20 disabled:bg-black/10 disabled:text-black/30"
            >
              {spotifyLoading ? "…" : "Buscar"}
            </button>
          </div>

          {spotifyError && (
            <p className="mt-3 font-mono text-[11px] text-black/60">{spotifyError}</p>
          )}

          {spotifyResults.length > 0 && (
            <div className="mt-3 space-y-2">
              {spotifyResults.map((s) => (
                <button
                  key={s.spotifyArtistId}
                  onClick={() => handleSpotifySelect(s)}
                  className="flex w-full items-center gap-3 border border-black bg-white p-3 text-left transition-colors hover:bg-[#F4F1EA]"
                >
                  {s.imageUrl ? (
                    <Image
                      src={s.imageUrl}
                      alt={s.name}
                      width={48}
                      height={48}
                      className="h-12 w-12 shrink-0 object-cover grayscale"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-black bg-[#F4F1EA]">
                      <Music2 className="h-5 w-5 text-black/60" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-sans text-sm font-black uppercase tracking-tight text-black">{s.name}</p>
                    <div className="mt-0.5 flex items-center gap-3 font-mono text-[11px] text-black/60">
                      {s.genres.length > 0 && <span>{s.genres.slice(0, 2).join(" · ")}</span>}
                      <span className="flex items-center gap-0.5">
                        <Users className="h-2.5 w-2.5" />
                        {s.followers.toLocaleString("es-ES")}
                      </span>
                      <span className="flex items-center gap-0.5">
                        <Star className="h-2.5 w-2.5" />
                        {s.popularity}
                      </span>
                    </div>
                  </div>
                  <Check className="h-4 w-4 shrink-0 text-black/55" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
