"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { TonightStrip } from "@/components/descent/tonight-strip"
import { GENRE_LABELS, type MusicGenre } from "@/lib/api/discovery"

const POPULAR: MusicGenre[] = ["ROCK", "TECHNO", "INDIE", "HIP_HOP", "FLAMENCO", "JAZZ", "ELECTRONIC", "POP"]
const MAX_PICKS = 3

/** Punto de partida: eliges desde qué género bajas (tus géneros del perfil, preseleccionados). */
export function StartScreen({
  favoriteGenres,
  onStart,
}: {
  favoriteGenres: string[]
  onStart: (genres: string[]) => void
}) {
  const favs = favoriteGenres.filter((g): g is MusicGenre => g in GENRE_LABELS && g !== "SURPRISE")
  const options = [...favs, ...POPULAR.filter((g) => !favs.includes(g))].slice(0, 8)
  const [picked, setPicked] = useState<string[]>([])
  const seeded = useRef(false)

  // Los géneros del perfil llegan tarde: se preseleccionan una sola vez.
  useEffect(() => {
    if (seeded.current || favs.length === 0) return
    seeded.current = true
    setPicked(favs.slice(0, MAX_PICKS))
  }, [favs])

  function toggle(g: string) {
    setPicked((cur) => (cur.includes(g) ? cur.filter((x) => x !== g) : cur.length >= MAX_PICKS ? cur : [...cur, g]))
  }

  return (
    <div>
      <TonightStrip />

      <p className="font-mono text-xs font-bold uppercase tracking-[0.3em]" style={{ color: "var(--d-muted)" }}>
        {"// Superficie"}
      </p>
      <h2 className="mt-1 font-sans text-[2.6rem]! font-black uppercase leading-[0.9] tracking-tight">
        ¿Desde dónde bajas?
      </h2>
      <p className="mt-3 font-mono text-[11px] font-bold uppercase leading-relaxed tracking-wider" style={{ color: "var(--d-muted)" }}>
        Elige hasta {MAX_PICKS} géneros. Iremos bajando de lo más conocido a lo que casi nadie ha oído.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-2">
        {options.map((g) => {
          const on = picked.includes(g)
          return (
            <button
              key={g}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(g)}
              className={`min-h-16 border-2 px-3 text-left font-sans text-xl font-black uppercase leading-tight tracking-tight transition-colors ${
                on ? "border-[#FF3B00] bg-[#FF3B00] text-black" : ""
              }`}
              style={on ? undefined : { borderColor: "var(--d-fg)", background: "var(--d-card)" }}
            >
              {GENRE_LABELS[g]}
              {favs.includes(g) && (
                <span className="mt-0.5 block font-mono text-[10px] font-bold tracking-widest opacity-70">Tuyo</span>
              )}
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={() => onStart(picked)}
        className="mt-5 flex min-h-16 w-full items-center justify-between border-2 border-black bg-black px-4 font-sans text-xl font-black uppercase tracking-tight text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
      >
        {picked.length > 0 ? "Empezar a bajar" : "Bajar sin género"}
        <span aria-hidden className="text-2xl">
          ↓
        </span>
      </button>

      <Link
        href="/descubre"
        className="mt-4 block text-center font-mono text-[11px] font-bold uppercase tracking-widest underline underline-offset-4"
      >
        Buscar un artista por nombre
      </Link>
    </div>
  )
}
