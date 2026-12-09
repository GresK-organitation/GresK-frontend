"use client"

import { useCallback, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { AuthModal } from "@/components/auth/auth-modal"
import { Navbar } from "@/components/dashboard/navbar"
import { DepthRail } from "@/components/descent/depth-rail"
import { LevelScreen } from "@/components/descent/level-screen"
import { MyDescent } from "@/components/descent/my-descent"
import { StartScreen } from "@/components/descent/start-screen"
import { useDescentStats } from "@/hooks/use-descent-stats"
import { useAuth } from "@/lib/auth-context"
import { removeBringThemVote, voteBringThem, type DiscoveryArtistSummaryResponse } from "@/lib/api/discovery"
import { LEVELS, MAX_LEVEL, levelVars, parseLevel, type DepthLevel } from "@/lib/discovery/depth"

/**
 * Explora como "El Descenso": eliges desde dónde bajas y cada nivel (de lo más conocido al
 * subsuelo) es una pantalla. El estado vive en la URL (`?desde=ROCK,TECHNO&nivel=2`).
 */
export function DescentView({ favoriteGenres }: { favoriteGenres: string[] }) {
  const router = useRouter()
  const params = useSearchParams()
  const { isLoggedIn } = useAuth()
  const stats = useDescentStats(isLoggedIn)
  const [authOpen, setAuthOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const level = parseLevel(params.get("nivel"))
  const genres = (params.get("desde") ?? "").split(",").filter(Boolean)
  const demo = process.env.NODE_ENV !== "production" && params.get("demo") === "1"
  const started = level !== null
  const current = LEVELS[level ?? 0]

  const go = useCallback(
    (nextLevel: DepthLevel | null, nextGenres: string[] = genres) => {
      const q = new URLSearchParams()
      if (nextLevel !== null) {
        if (nextGenres.length) q.set("desde", nextGenres.join(","))
        q.set("nivel", String(nextLevel))
      }
      if (demo) q.set("demo", "1")
      router.push(`/explora${q.size ? `?${q}` : ""}`, { scroll: true })
    },
    // genres cambia con la URL
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [router, demo, params],
  )

  function descend() {
    if (level === null || level >= MAX_LEVEL) return
    navigator.vibrate?.(15)
    go((level + 1) as DepthLevel)
  }

  async function want(artist: DiscoveryArtistSummaryResponse) {
    if (!isLoggedIn) return setAuthOpen(true)
    const already = stats.entries.find((e) => e.artistId === artist.artistId)?.sources.includes("want")
    try {
      if (already) {
        await removeBringThemVote(artist.artistId)
        stats.forget(artist.artistId, "want")
      } else {
        await voteBringThem(artist.artistId, "DISCOVERY_LIST")
        stats.discover(artist, "want")
      }
      setNotice(null)
    } catch (e) {
      // Límite diario, artista no elegible o ruta de backend no disponible.
      setNotice(e instanceof Error ? e.message : "No se ha podido registrar tu voto.")
    }
  }

  return (
    <div
      className="min-h-screen transition-colors duration-700 motion-reduce:transition-none"
      style={{ ...levelVars(current), background: "var(--d-bg)", color: "var(--d-fg)" }}
    >
      <Navbar />
      <main className="mx-auto max-w-md px-4 pb-32 pt-24">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b-2 pb-3" style={{ borderColor: "var(--d-fg)" }}>
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.3em]" style={{ color: "var(--d-muted)" }}>
              {"// Música y artistas"}
            </p>
            <h1 className="mt-1 font-sans text-[1.65rem] font-black uppercase leading-none tracking-tight">
              GRESK <span className="text-[#FF3B00]">{"//"}</span> EXPLORA
            </h1>
          </div>
          <MyDescent />
        </header>

        {notice && (
          <p className="mb-4 border p-3 font-mono text-[11px] font-bold uppercase leading-snug tracking-wide" style={{ borderColor: "var(--d-line)" }}>
            [ ! ] {notice}
          </p>
        )}

        {!started ? (
          <StartScreen favoriteGenres={favoriteGenres} onStart={(g) => go(0, g)} />
        ) : (
          <div className="flex gap-4">
            <DepthRail level={level} onGo={(l) => go(l)} />
            <LevelScreen
              level={level}
              genres={genres}
              demo={demo}
              entries={stats.entries}
              stampFor={stats.stampFor}
              onDescend={descend}
              onChangeStart={() => go(null)}
              onDiscover={stats.discover}
              onUnsave={(id) => stats.forget(id, "save")}
              onWant={want}
            />
          </div>
        )}
      </main>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  )
}
