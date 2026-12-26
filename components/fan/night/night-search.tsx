"use client"

import { forwardRef, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowUpRight, Clock, Search } from "lucide-react"
import { PLACEHOLDER_QUERIES, genreQueryWord, likesLabel, parseNightQuery } from "@/lib/utils/night-query"
import type { NightSummary } from "@/components/fan/night/use-night-plan"

const RECENT_KEY = "gresk:mi-noche:recientes"
const RECENT_MAX = 3
const EXAMPLE = "rock cerca de mí el finde hasta 15€"

function readRecent(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]")
    return Array.isArray(raw) ? raw.filter((x) => typeof x === "string").slice(0, RECENT_MAX) : []
  } catch {
    return []
  }
}

function saveRecent(q: string): string[] {
  const clean = q.trim()
  if (!clean) return readRecent()
  const next = [clean, ...readRecent().filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, RECENT_MAX)
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {}
  return next
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

interface Suggestion {
  query: string
  label: string
  detail: string
  kind: "forYou" | "offer"
}

/**
 * Buscador de Mi Noche. Vacío, el texto gris va cambiando para enseñar que se le puede hablar con
 * naturalidad; al tocarlo propone búsquedas hechas con tus géneros y tus búsquedas recientes.
 */
export const NightSearch = forwardRef<
  HTMLInputElement,
  {
    query: string
    onQueryChange: (q: string) => void
    genres: string[]
    nights: NightSummary[]
    offerCount: number
  }
>(function NightSearch({ query, onQueryChange, genres, nights, offerCount }, inputRef) {
  const [focused, setFocused] = useState(false)
  const [tick, setTick] = useState(0)
  // Solo se ve con el campo enfocado, así que leerlo al montar no cambia el primer pintado.
  const [recent, setRecent] = useState<string[]>(() => (typeof window === "undefined" ? [] : readRecent()))

  // El ejemplo del texto gris rota solo mientras el campo está vacío y sin foco.
  useEffect(() => {
    if (focused || query) return
    const id = setInterval(() => setTick((t) => t + 1), 3500)
    return () => clearInterval(id)
  }, [focused, query])

  const suggestions = useMemo<Suggestion[]>(() => {
    const out: Suggestion[] = []
    const weekend = nights.filter((n) => [5, 6, 0].includes(n.start.getDay()))
    const count = (list: NightSummary[], g: string) =>
      list.reduce((acc, n) => acc + n.items.filter((i) => i.event.genres?.includes(g)).length, 0)
    for (const g of genres.slice(0, 2)) {
      const word = genreQueryWord(g)
      const tonight = count(nights.slice(0, 1), g)
      const finde = count(weekend, g)
      const week = count(nights, g)
      const [when, n] = tonight ? ["esta noche", tonight] : finde ? ["este finde", finde] : ["esta semana", week]
      out.push({
        query: `${word} ${when}`,
        label: cap(`${word} ${when}`),
        detail: n ? `${plural(n, "evento", "eventos")} · ${likesLabel(g)}` : likesLabel(g),
        kind: "forYou",
      })
    }
    if (offerCount > 0) {
      out.push({
        query: "barato cerca de mí",
        label: "Barato cerca de mí",
        detail: `Incluye ${plural(offerCount, "oferta", "ofertas")} de última hora`,
        kind: "offer",
      })
    }
    if (out.length < 2) {
      out.push({ query: "gratis esta semana", label: "Gratis esta semana", detail: "Planes sin entrada", kind: "forYou" })
    }
    return out
  }, [genres, nights, offerCount])

  const example = useMemo(() => parseNightQuery(EXAMPLE).tags, [])
  const showPanel = focused && !query.trim()

  function pick(q: string) {
    onQueryChange(q)
    setRecent(saveRecent(q))
    ;(inputRef as React.RefObject<HTMLInputElement | null>)?.current?.blur()
  }

  function cancel() {
    onQueryChange("")
    setFocused(false)
    ;(inputRef as React.RefObject<HTMLInputElement | null>)?.current?.blur()
  }

  return (
    <div
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
    >
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          setRecent(saveRecent(query))
          ;(inputRef as React.RefObject<HTMLInputElement | null>)?.current?.blur()
        }}
        className="flex items-center gap-2"
      >
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Buscar eventos</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black/60" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            enterKeyHint="search"
            placeholder={focused ? "¿Qué te apetece?" : `Prueba: ${PLACEHOLDER_QUERIES[tick % PLACEHOLDER_QUERIES.length]}`}
            className={`min-h-11 w-full border bg-white py-2 pl-9 pr-3 font-mono text-sm text-black outline-none placeholder:text-black/55 ${
              focused ? "border-2 border-black" : "border-black"
            }`}
          />
        </label>
        {(focused || query) && (
          <button
            type="button"
            onClick={cancel}
            className="min-h-11 shrink-0 px-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black hover:text-[#c42e00]"
          >
            Cancelar
          </button>
        )}
      </form>

      {showPanel && (
        // preventDefault en mousedown: el campo no pierde el foco al tocar una sugerencia.
        <div onMouseDown={(e) => e.preventDefault()} className="mt-4">
          <p className="mb-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">{"//"} Para ti</p>
          <ul className="border-t border-black/15">
            {suggestions.map((s) => (
              <li key={s.query}>
                <button
                  type="button"
                  onClick={() => pick(s.query)}
                  className="flex min-h-13 w-full items-center gap-3 border-b border-black/15 py-2 text-left hover:text-[#c42e00]"
                >
                  <span
                    aria-hidden
                    className={`h-2.5 w-2.5 shrink-0 ${s.kind === "offer" ? "bg-black" : "border-[1.5px] border-black"}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-bold">{s.label}</span>
                    <span className="mt-0.5 block font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
                      {s.detail}
                    </span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden />
                </button>
              </li>
            ))}
          </ul>

          {recent.length > 0 && (
            <>
              <p className="mb-1 mt-5 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                {"//"} Recientes
              </p>
              <ul className="border-t border-black/15">
                {recent.map((r) => (
                  <li key={r}>
                    <button
                      type="button"
                      onClick={() => pick(r)}
                      className="flex min-h-12 w-full items-center gap-3 border-b border-black/15 text-left text-[15px] hover:text-[#c42e00]"
                    >
                      <Clock className="h-4 w-4 shrink-0 text-black/60" aria-hidden />
                      {r}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="mt-6 border border-dashed border-black bg-white p-3.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">Puedes escribir como hablas</p>
            <p className="mt-2 font-mono text-[13px] text-black">“{EXAMPLE}”</p>
            <p className="mt-2.5 flex flex-wrap gap-1.5">
              {example.map((t) => (
                <span key={t} className="bg-black px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                  {t}
                </span>
              ))}
            </p>
          </div>

          <Link
            href="/buscar"
            className="mt-3 flex min-h-11 items-center justify-center font-mono text-[11px] font-bold uppercase tracking-widest text-black/70 hover:text-[#c42e00]"
          >
            ¿Artistas o personas? Buscar en todo GresK -&gt;
          </Link>
        </div>
      )}
    </div>
  )
})
