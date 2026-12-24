"use client"

import { Users, CalendarDays, Loader2, Music2, TrendingUp, Disc3 } from "lucide-react"
import { getArtistTraction } from "@/lib/api/traction"
import { getArtistSpotifyMetrics } from "@/lib/api/spotify-metrics"
import { useLoad } from "@/hooks/use-load"
import { errorMessage } from "@/lib/toast"

export function ArtistTractionPanel({ artistId }: { artistId: string }) {
  const { data: snapshot, error, loading } = useLoad(artistId, () => getArtistTraction(artistId))
  const { data: spotify, error: spotifyError, loading: spotifyLoading } = useLoad(artistId, () => getArtistSpotifyMetrics(artistId))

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
          <div className="border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">{errorMessage(spotifyError, "No se pudieron cargar las métricas de Spotify")}</div>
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
        <div className="border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">{errorMessage(error, "No se pudo cargar la tracción")}</div>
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
