"use client"

import { useEffect, useState } from "react"
import { Users, CalendarDays, Loader2, Music2, TrendingUp, Disc3 } from "lucide-react"
import { type TractionSnapshot, getArtistTraction } from "@/lib/api/traction"
import { type ArtistSpotifyMetrics, getArtistSpotifyMetrics } from "@/lib/api/spotify-metrics"
import { ApiException } from "@/lib/api/client"

export function ArtistTractionPanel({ artistId }: { artistId: string }) {
  const [snapshot, setSnapshot] = useState<TractionSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [spotify, setSpotify] = useState<ArtistSpotifyMetrics | null>(null)
  const [spotifyLoading, setSpotifyLoading] = useState(true)
  const [spotifyError, setSpotifyError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    getArtistTraction(artistId)
      .then(setSnapshot)
      .catch((e) => setError(e instanceof ApiException ? e.message : "No se pudo cargar la tracción"))
      .finally(() => setLoading(false))

    setSpotifyLoading(true)
    setSpotifyError(null)
    getArtistSpotifyMetrics(artistId)
      .then(setSpotify)
      .catch((e) => setSpotifyError(e instanceof ApiException ? e.message : "No se pudieron cargar las métricas de Spotify"))
      .finally(() => setSpotifyLoading(false))
  }, [artistId])

  return (
    <div className="space-y-6">
      {/* ── Spotify ──────────────────────────────────────────────────────────── */}
      <div className="space-y-4">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          Spotify
        </p>

        {spotifyLoading && (
          <div className="flex items-center gap-2 border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">
            <Loader2 className="h-4 w-4 animate-spin" />
            Cargando métricas de Spotify…
          </div>
        )}

        {!spotifyLoading && spotifyError && (
          <div className="border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">{spotifyError}</div>
        )}

        {!spotifyLoading && !spotifyError && !spotify && (
          <div className="border border-dashed border-black/40 bg-white p-6 text-center font-mono text-xs uppercase tracking-widest text-black/65">
            Sin datos de Spotify todavía — vincula el artista a un perfil de Spotify al editarlo, o espera al
            próximo snapshot (se recolecta cada 3 días).
          </div>
        )}

        {!spotifyLoading && !spotifyError && spotify && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="border border-black bg-white p-4">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                  <Music2 className="h-3 w-3" />
                  Seguidores en Spotify
                </div>
                <p className="mt-1.5 font-sans text-2xl font-black text-black">
                  {spotify.spotifyFollowers != null ? spotify.spotifyFollowers.toLocaleString("es-ES") : "—"}
                </p>
              </div>
              <div className="border border-black bg-white p-4">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                  <TrendingUp className="h-3 w-3" />
                  Popularidad
                </div>
                <p className="mt-1.5 font-sans text-2xl font-black text-black">
                  {spotify.spotifyPopularity != null ? `${spotify.spotifyPopularity}/100` : "—"}
                </p>
              </div>
              <div className="border border-black bg-white p-4">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                  <Disc3 className="h-3 w-3" />
                  Lanzamientos totales
                </div>
                <p className="mt-1.5 font-sans text-2xl font-black text-black">
                  {spotify.totalReleases != null ? spotify.totalReleases.toLocaleString("es-ES") : "—"}
                </p>
              </div>
            </div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
              Snapshot del {spotify.snapshotDate}
              {spotify.lastReleaseDate ? ` · Último lanzamiento: ${spotify.lastReleaseDate}` : ""}
            </p>
          </>
        )}

        <p className="font-mono text-[11px] text-black/60">
          Spotify no expone oyentes mensuales fuera de su panel privado (Spotify for Artists) — estos son los
          únicos datos disponibles vía la API pública.
        </p>
      </div>

      {/* ── Bandsintown ──────────────────────────────────────────────────────── */}
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
        Bandsintown
      </p>

      {loading && (
        <div className="flex items-center gap-2 border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">
          <Loader2 className="h-4 w-4 animate-spin" />
          Cargando tracción…
        </div>
      )}

      {!loading && error && (
        <div className="border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">{error}</div>
      )}

      {!loading && !error && !snapshot && (
        <div className="border border-dashed border-black/40 bg-white p-6 text-center font-mono text-xs uppercase tracking-widest text-black/65">
          Aún no hay datos de tracción para este artista — el snapshot se genera cada 3 días.
        </div>
      )}

      {!loading && !error && snapshot && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="border border-black bg-white p-4">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                <Users className="h-3 w-3" />
                Seguidores en Bandsintown
              </div>
              <p className="mt-1.5 font-sans text-2xl font-black text-black">
                {snapshot.bandsintownFollowers?.toLocaleString("es-ES") ?? "—"}
              </p>
            </div>
            <div className="border border-black bg-white p-4">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                <CalendarDays className="h-3 w-3" />
                Próximos conciertos anunciados
              </div>
              <p className="mt-1.5 font-sans text-2xl font-black text-black">
                {snapshot.bandsintownUpcomingShows?.toLocaleString("es-ES") ?? "—"}
              </p>
            </div>
          </div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
            Snapshot del {snapshot.snapshotDate}
          </p>
        </>
      )}
    </div>
  )
}
