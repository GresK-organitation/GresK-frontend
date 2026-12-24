"use client"

import Link from "next/link"
import { X } from "lucide-react"
import { useTabBarVisible } from "@/components/navigation/mobile-tab-bar"
import { usePlayer } from "@/lib/player-context"

/**
 * Reproductor fijo abajo (encima de la barra de pestañas, si la hay). Usa el reproductor
 * compacto de Spotify: según el navegador, puede hacer falta pulsar su propio botón de play.
 */
export function MiniPlayer() {
  const { current, close } = usePlayer()
  const aboveTabBar = useTabBarVisible()
  if (!current) return null

  return (
    <>
      {/* Hueco para que el reproductor no tape el final de la página. */}
      <div aria-hidden className="h-32 shrink-0 bg-[#F4F1EA]" />
      <aside
        aria-label="Reproductor"
        className={`fixed inset-x-0 z-40 mx-auto max-w-md border-t border-black bg-black text-white ${
          aboveTabBar ? "bottom-[calc(3.75rem+env(safe-area-inset-bottom))] md:bottom-0" : "bottom-0"
        }`}
      >
        <div className="flex items-center">
          <Link href={`/descubre/${current.artistId}`} className="min-w-0 flex-1 px-3 py-3">
            <span className="block truncate font-sans text-sm font-black uppercase">{current.name}</span>
          </Link>
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar el reproductor"
            className="flex h-11 w-11 shrink-0 items-center justify-center"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <iframe
          key={current.artistId}
          src={current.embed}
          title={`Escuchar a ${current.name}`}
          width="100%"
          height="80"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          className="block"
        />
      </aside>
    </>
  )
}
