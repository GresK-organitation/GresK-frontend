"use client"

import Link from "next/link"
import { X } from "lucide-react"
import { useDiscoveryLog } from "@/hooks/use-discovery-log"
import { GENRE_LABELS } from "@/lib/api/discovery"
import type { MusicGenre } from "@/lib/api/types/discovery"

/** Artistas guardados con el corazón en Explora. Se guardan en este navegador; sin ninguno no se pinta. */
export function SavedArtists() {
  const { entries, forget } = useDiscoveryLog()
  const saved = entries.filter((e) => e.sources.includes("save")).reverse()
  if (saved.length === 0) return null

  return (
    <section className="mt-6" aria-label="Artistas guardados">
      <h2 className="mb-2 font-sans text-xl! font-black uppercase tracking-tight text-black">Guardados · {saved.length}</h2>
      <ul className="border border-black bg-white">
        {saved.map((e) => (
          <li key={e.artistId} className="flex items-center border-b border-black/15 last:border-b-0">
            <Link href={`/descubre/${e.artistId}`} className="min-w-0 flex-1 px-3 py-3">
              <span className="block truncate font-sans text-base font-black uppercase text-black">{e.name}</span>
              <span className="block truncate font-mono text-[11px] font-bold uppercase tracking-wider text-black/65">
                {[e.genres.map((g) => GENRE_LABELS[g as MusicGenre] ?? g).slice(0, 2).join(" / "), e.origin.split(",")[0]]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => forget(e.artistId, "save")}
              aria-label={`Quitar ${e.name} de guardados`}
              className="flex h-12 w-12 shrink-0 items-center justify-center text-black"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
