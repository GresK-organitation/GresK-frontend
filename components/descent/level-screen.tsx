"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowDown } from "lucide-react"
import { ArtistRow } from "@/components/descent/artist-row"
import { SkeletonBlock } from "@/components/ui/editorial"
import { useLevelArtists } from "@/hooks/use-level-artists"
import type { DiscoverySource, DiscoveryEntry } from "@/hooks/use-discovery-log"
import { GENRE_LABELS, type DiscoveryArtistSummaryResponse, type MusicGenre } from "@/lib/api/discovery"
import { LEVELS, MAX_LEVEL, type DepthLevel } from "@/lib/discovery/depth"

/** Una pantalla = un nivel: título grande, pocos artistas y el botón para bajar. */
export function LevelScreen({
  level,
  genres,
  demo,
  entries,
  stampFor,
  onDescend,
  onChangeStart,
  onDiscover,
  onUnsave,
  onWant,
}: {
  level: DepthLevel
  genres: string[]
  demo: boolean
  entries: DiscoveryEntry[]
  stampFor: (artistId: string) => "attended" | "grew" | null
  onDescend: () => void
  onChangeStart: () => void
  onDiscover: (artist: DiscoveryArtistSummaryResponse, source: DiscoverySource) => void
  onUnsave: (artistId: string) => void
  onWant: (artist: DiscoveryArtistSummaryResponse) => void
}) {
  const [round, setRound] = useState(0)
  const [listeningId, setListeningId] = useState<string | null>(null)
  const [shown, setShown] = useState(true)
  const firstRender = useRef(true)
  const info = LEVELS[level]
  const next = level < MAX_LEVEL ? LEVELS[level + 1] : null
  const { artists, broadened, loading, error } = useLevelArtists(level, genres, round, demo)

  // Cada nivel entra deslizándose desde abajo (sin movimiento si el usuario lo prefiere).
  useEffect(() => {
    setRound(0)
    setListeningId(null)
    // La primera pantalla ya se ve; solo los cambios de nivel se animan.
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    setShown(false)
    const id = setTimeout(() => setShown(true), 30)
    return () => clearTimeout(id)
  }, [level])

  const sourcesOf = (id: string) => entries.find((e) => e.artistId === id)?.sources ?? []

  return (
    <section
      aria-labelledby="level-title"
      className={`min-w-0 flex-1 transition-[opacity,transform] duration-500 motion-reduce:transition-none ${
        shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
    >
      <p className="font-mono text-xs font-bold uppercase tracking-[0.3em]" style={{ color: "var(--d-muted)" }}>
        {`// Nivel ${level} de ${MAX_LEVEL}`}
      </p>
      <h2
        id="level-title"
        className="mt-1 font-sans text-[2.6rem]! font-black uppercase leading-[0.9] tracking-tight"
        style={{ color: "var(--d-fg)" }}
      >
        {info.name}
      </h2>
      <p className="mt-2 font-mono text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--d-muted)" }}>
        {info.hint}
      </p>

      <p className="mt-3 flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider">
        <span style={{ color: "var(--d-muted)" }}>Desde</span>
        {genres.length > 0 ? (
          genres.map((g) => (
            <span key={g} className="bg-[#FF3B00] px-1.5 py-0.5 text-black">
              {GENRE_LABELS[g as MusicGenre] ?? g}
            </span>
          ))
        ) : (
          <span style={{ color: "var(--d-fg)" }}>cualquier género</span>
        )}
        <button type="button" onClick={onChangeStart} className="ml-1 underline underline-offset-2">
          Cambiar
        </button>
      </p>

      {broadened && (
        <p
          className="mt-3 border p-2 font-mono text-[11px] font-bold uppercase leading-snug tracking-wide"
          style={{ borderColor: "var(--d-line)", color: "var(--d-fg)" }}
        >
          [ ! ] Pocos artistas de tu género a este nivel: te enseñamos otros.
        </p>
      )}

      <div className="mt-5">
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <SkeletonBlock key={i} className="h-16 border-0 bg-white/10" />
            ))}
          </div>
        ) : error ? (
          <p className="border p-4 font-mono text-xs font-bold uppercase" style={{ borderColor: "var(--d-line)" }}>
            No se han podido cargar los artistas. Prueba de nuevo.
          </p>
        ) : artists.length === 0 ? (
          <p
            className="border border-dashed p-4 font-mono text-xs font-bold uppercase leading-relaxed tracking-wide"
            style={{ borderColor: "var(--d-line)", color: "var(--d-fg)" }}
          >
            Aún no hay nadie en este nivel. Sigue bajando.
          </p>
        ) : (
          <ul className="space-y-2">
            {artists.map((a) => (
              <ArtistRow
                key={a.artistId}
                artist={a}
                sources={sourcesOf(a.artistId)}
                stamp={!!stampFor(a.artistId)}
                listening={listeningId === a.artistId}
                onToggleListen={() => setListeningId((cur) => (cur === a.artistId ? null : a.artistId))}
                onDiscover={(source) => onDiscover(a, source)}
                onWant={() => onWant(a)}
                onUnsave={() => onUnsave(a.artistId)}
              />
            ))}
          </ul>
        )}

        {artists.length > 0 && (
          <button
            type="button"
            onClick={() => setRound((r) => r + 1)}
            className="mt-3 min-h-11 w-full border-2 border-dashed font-mono text-xs font-bold uppercase tracking-widest"
            style={{ borderColor: "var(--d-line)", color: "var(--d-fg)" }}
          >
            [ Más como estos ]
          </button>
        )}
      </div>

      {next ? (
        <button
          type="button"
          onClick={onDescend}
          className="mt-6 flex min-h-16 w-full items-center justify-between border-2 border-[#FF3B00] bg-[#FF3B00] px-4 text-left text-black transition-transform active:translate-y-0.5"
        >
          <span>
            <span className="block font-mono text-[11px] font-bold uppercase tracking-widest">
              Bajar al nivel {next.level}
            </span>
            <span className="block font-sans text-xl font-black uppercase leading-tight tracking-tight">
              {next.name}
            </span>
          </span>
          <ArrowDown className="h-7 w-7" strokeWidth={3} />
        </button>
      ) : (
        <div className="mt-6 border-2 p-4" style={{ borderColor: "var(--d-line)", color: "var(--d-fg)" }}>
          <p className="font-sans text-xl font-black uppercase leading-tight tracking-tight">Has llegado al fondo</p>
          <p className="mt-1 font-mono text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--d-muted)" }}>
            Lo que descubras aquí es lo que nadie más ha oído todavía.
          </p>
          <button
            type="button"
            onClick={onChangeStart}
            className="mt-3 min-h-11 border-2 border-[#FF3B00] px-4 font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]"
          >
            [ Empezar otro descenso ]
          </button>
        </div>
      )}
    </section>
  )
}
