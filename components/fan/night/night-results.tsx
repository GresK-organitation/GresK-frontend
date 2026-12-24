"use client"

import { Fragment, useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { X } from "lucide-react"
import { EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import { getEvents } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { parseNightQuery, type NightWhen } from "@/lib/utils/night-query"
import { dayHeading, nightStart } from "@/lib/utils/night"
import { TimelineRow } from "@/components/fan/night/timeline-row"
import { IN_PROGRESS_MS, type PlanItem } from "@/components/fan/night/use-night-plan"

const PAGE_SIZE = 20
/** Radio de "cerca de ti". */
const NEAR_METERS = 5000

/** Rango de fechas (ISO) que pide el backend según el "cuándo" entendido en la consulta. */
function whenRange(when: NightWhen, now: number): { dateFrom: string; dateTo?: string } {
  const from = new Date(now - IN_PROGRESS_MS)
  if (when === "today") return { dateFrom: from.toISOString(), dateTo: nightStart(now, 1).toISOString() }
  if (when === "tomorrow") return { dateFrom: nightStart(now, 1).toISOString(), dateTo: nightStart(now, 2).toISOString() }
  if (when === "week") return { dateFrom: from.toISOString(), dateTo: nightStart(now, 7).toISOString() }
  if (when === "month") return { dateFrom: from.toISOString(), dateTo: new Date(now + 30 * 86_400_000).toISOString() }
  if (when === "weekend") {
    const d = new Date(now)
    const day = d.getDay() // 0 dom … 6 sáb
    const start = new Date(d)
    // Ya en fin de semana (vie noche–dom) arranca ya; si no, el próximo viernes a las 18:00.
    if (!(day === 5 && d.getHours() >= 18) && day !== 6 && day !== 0) {
      start.setDate(d.getDate() + ((5 - day + 7) % 7))
      start.setHours(18, 0, 0, 0)
    } else {
      start.setTime(from.getTime())
    }
    const end = new Date(start)
    end.setDate(start.getDate() + ((8 - start.getDay()) % 7 || 7)) // lunes siguiente
    end.setHours(6, 0, 0, 0)
    return { dateFrom: start.toISOString(), dateTo: end.toISOString() }
  }
  return { dateFrom: from.toISOString() }
}

/**
 * Resultados del buscador (o "ver todo lo que viene"): lista por días, sin tope de noches,
 * con lo que ha entendido el intérprete, "cargar más" y "limpiar".
 */
export function NightResults({
  query,
  browseAll,
  now,
  toItem,
  onClear,
}: {
  query: string
  browseAll: boolean
  now: number
  toItem: (e: EventResponse) => PlanItem
  onClear: () => void
}) {
  const parsed = useMemo(() => parseNightQuery(query), [query])
  const [found, setFound] = useState<EventResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)

  const fetchPage = useCallback(
    (pageNumber: number) =>
      getEvents({
        q: parsed.text || undefined,
        genre: parsed.genre ?? undefined,
        maxPrice: parsed.maxPrice ?? undefined,
        ...whenRange(parsed.when, Date.now()),
        page: pageNumber,
        // "Cerca" se filtra aquí (el backend no filtra por distancia): se piden más por página.
        size: parsed.near ? 50 : PAGE_SIZE,
      }).then((rows) => ({ rows, more: rows.length === (parsed.near ? 50 : PAGE_SIZE) })),
    [parsed],
  )

  // Cada cambio de consulta vuelve a la página 0 (con un pequeño debounce al teclear).
  useEffect(() => {
    let cancelled = false
    const t = setTimeout(() => {
      setLoading(true)
      fetchPage(0)
        .then(({ rows, more }) => {
          if (cancelled) return
          setFound(rows)
          setPage(0)
          setHasMore(more)
        })
        .catch(() => !cancelled && setFound([]))
        .finally(() => !cancelled && setLoading(false))
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [fetchPage, browseAll])

  function loadMore() {
    const next = page + 1
    setLoading(true)
    fetchPage(next)
      .then(({ rows, more }) => {
        setFound((cur) => [...cur, ...rows])
        setPage(next)
        setHasMore(more)
      })
      .catch(() => setHasMore(false))
      .finally(() => setLoading(false))
  }

  const items = useMemo(
    () =>
      found
        .filter((e) => e.eventDate && e.status !== "CANCELLED")
        .map(toItem)
        .filter((i) => !parsed.near || (i.userMeters != null && i.userMeters <= NEAR_METERS))
        .sort((a, b) => a.start - b.start),
    [found, toItem, parsed.near],
  )

  return (
    <div>
      {parsed.understood && (
        <p className="mb-3 flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
          Entendido:
          {parsed.tags.map((t) => (
            <span key={t} className="bg-black px-1.5 py-0.5 text-white">
              {t}
            </span>
          ))}
          {parsed.text && <span className="border border-black px-1.5 py-0.5 text-black">“{parsed.text}”</span>}
        </p>
      )}

      <div className="mb-4 flex items-center justify-between gap-3 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
        <span>
          {loading && items.length === 0
            ? "Buscando…"
            : browseAll && !query.trim()
              ? "Todo lo que viene"
              : `${items.length}${hasMore ? "+" : ""} ${items.length === 1 ? "resultado" : "resultados"}`}
        </span>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex min-h-9 items-center gap-1 border border-black bg-white px-2 text-black hover:bg-black hover:text-white"
        >
          <X className="h-3 w-3" /> Limpiar
        </button>
      </div>

      {loading && items.length === 0 ? (
        <div className="space-y-3">
          <SkeletonBlock className="h-24" />
          <SkeletonBlock className="h-24" />
        </div>
      ) : items.length === 0 ? (
        <div>
          <EmptyBlock
            title="Sin resultados"
            description={
              parsed.near
                ? "No hay nada a menos de 5 km con esos criterios. Prueba sin “cerca”."
                : "Prueba con otras palabras o con menos condiciones."
            }
          />
          <Link
            href="/buscar"
            className="mt-3 flex min-h-11 items-center justify-center font-mono text-[11px] font-bold uppercase tracking-widest text-black/70 hover:text-[#c42e00]"
          >
            ¿Buscas artistas o personas? Buscar en todo GresK -&gt;
          </Link>
        </div>
      ) : (
        <ol className="relative">
          <span aria-hidden className="absolute bottom-0 left-[4.45rem] top-0 w-0.5 bg-black" />
          {items.map((item, i) => {
            const prev = items[i - 1]
            const showDay = !prev || dayHeading(prev.start) !== dayHeading(item.start)
            return (
              <Fragment key={item.event.id}>
                {showDay && (
                  <li className="relative mb-3 mt-6 pl-20 first:mt-0">
                    <span className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-black/60">
                      {"//"} {dayHeading(item.start)}
                    </span>
                  </li>
                )}
                <TimelineRow
                  item={item}
                  now={now}
                  open={openId === item.event.id}
                  onToggle={() => setOpenId((cur) => (cur === item.event.id ? null : item.event.id))}
                />
              </Fragment>
            )
          })}
        </ol>
      )}

      {hasMore && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loading}
          className="mt-4 flex min-h-12 w-full items-center justify-center border-2 border-black bg-white font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white disabled:opacity-50"
        >
          {loading ? "Cargando…" : "[ CARGAR MÁS ]"}
        </button>
      )}
    </div>
  )
}
