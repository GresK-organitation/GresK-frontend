"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { MapPin, Mic2, Volume2, Users, Building2, ListMusic, Award, TrendingUp } from "lucide-react"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EditorialBackLink,
  EditorialShell,
  EmptyBlock,
  SectionHeading,
  SkeletonBlock,
  editorialTabClass,
} from "@/components/ui/editorial"
import { Poster } from "@/components/fan/explora/feed-card"
import { decimal } from "@/lib/events/sheet"
import { YearInNights } from "@/components/fan/profile/year-in-nights"
import { getUserAttendedEvents } from "@/lib/api/review"
import type { AttendedEventResponse } from "@/lib/api/types/review"

// ── Tipo local ────────────────────────────────────────────────────────────────

interface AttendedEvent {
  id: string               // ticketId
  eventId: string
  title: string
  date: string             // "2026-04-05" ISO local date
  venue: string
  imageUrl: string
  genre: string
  userRating: number
  attendedAt: string       // same as date, ISO local date
  ratings: {
    artista: number
    sonido: number
    ambiente: number
    sala: number
    repertorio: number
  }
  comment?: string
  photoUrl?: string
  pointsEarned: number
  communityAvg: number
  pending?: boolean
  reviewId?: string
}

function mapResponse(r: AttendedEventResponse): AttendedEvent {
  return {
    id: r.ticketId,
    eventId: r.eventId,
    title: r.title,
    date: r.date ?? "",
    venue: r.venue ?? "",
    imageUrl: r.coverImageUrl ?? "",
    genre: r.genre ?? "",
    userRating: r.overallRating,
    attendedAt: r.date ?? "",
    ratings: {
      artista: r.artistRating,
      sonido: r.soundRating,
      ambiente: r.ambienceRating,
      sala: r.venueRating,
      repertorio: r.setlistRating,
    },
    comment: r.comment ?? undefined,
    photoUrl: r.photoUrl ?? undefined,
    pointsEarned: r.pointsAwarded,
    communityAvg: r.communityAvgRating,
    pending: r.pending,
    reviewId: r.reviewId ?? undefined,
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const MONTHS_ES = [
  "Enero","Febrero","Marzo","Abril","Mayo","Junio",
  "Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre",
]

/** "Vie 16 oct" */
function fmtDay(iso: string): string {
  if (!iso) return ""
  const label = new Date(iso + "T00:00:00").toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" }).replace(",", "")
  return label.charAt(0).toUpperCase() + label.slice(1)
}

type SortKey = "recent" | "rating" | "points"

const CATEGORY_META = [
  { key: "artista" as const, label: "Artista", icon: Mic2 },
  { key: "sonido" as const, label: "Sonido", icon: Volume2 },
  { key: "ambiente" as const, label: "Ambiente", icon: Users },
  { key: "sala" as const, label: "Sala", icon: Building2 },
  { key: "repertorio" as const, label: "Repertorio", icon: ListMusic },
]

// ── Page ──────────────────────────────────────────────────────────────────────

export default function MyEventsPage() {
  const [allEvents, setAllEvents] = useState<AttendedEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [sort, setSort] = useState<SortKey>("recent")
  const [genreFilter, setGenreFilter] = useState<string>("all")
  const [yearFilter, setYearFilter] = useState<string>("all")
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [onlyPending, setOnlyPending] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getUserAttendedEvents()
      .then((data) => setAllEvents(data.map(mapResponse)))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }, [])

  // ── Derivados ───────────────────────────────────────────────────────────
  const reviewed = allEvents.filter((e) => e.reviewId)
  const pending  = allEvents.filter((e) => e.pending)

  const totalEvents = allEvents.length
  const avgRating = reviewed.length
    ? reviewed.reduce((acc, e) => acc + e.userRating, 0) / reviewed.length
    : 0
  const totalPoints = allEvents.reduce((a, e) => a + e.pointsEarned, 0)

  const insights = useMemo(() => {
    if (!reviewed.length) return null
    const catTotals: Record<string, { sum: number; count: number }> = {}
    CATEGORY_META.forEach(({ key }) => (catTotals[key] = { sum: 0, count: 0 }))
    reviewed.forEach((e) => {
      CATEGORY_META.forEach(({ key }) => {
        catTotals[key].sum += e.ratings[key]
        catTotals[key].count += 1
      })
    })
    const catAvgs = Object.entries(catTotals).map(([k, v]) => ({
      key: k,
      avg: v.sum / v.count,
    }))
    const mostDemanding = catAvgs.reduce((a, b) => (a.avg < b.avg ? a : b))

    const venueCounts: Record<string, number> = {}
    reviewed.forEach((e) => {
      if (e.venue) venueCounts[e.venue] = (venueCounts[e.venue] || 0) + 1
    })
    const favVenue = Object.entries(venueCounts).sort((a, b) => b[1] - a[1])[0]

    const genreCounts: Record<string, number> = {}
    reviewed.forEach((e) => {
      const main = e.genre.split("/")[0].trim()
      genreCounts[main] = (genreCounts[main] || 0) + 1
    })
    const favGenre = Object.entries(genreCounts).sort((a, b) => b[1] - a[1])[0]

    return {
      mostDemanding: {
        label: CATEGORY_META.find((c) => c.key === mostDemanding.key)?.label ?? "",
        avg: mostDemanding.avg,
      },
      favVenue: favVenue ? { name: favVenue[0], visits: favVenue[1] } : null,
      favGenre: favGenre[0],
    }
  }, [reviewed])

  const availableGenres = useMemo(() => {
    const set = new Set<string>()
    allEvents.forEach((e) => e.genre && set.add(e.genre.split("/")[0].trim()))
    return Array.from(set)
  }, [allEvents])

  const availableYears = useMemo(() => {
    const set = new Set<string>()
    allEvents.forEach((e) => e.attendedAt && set.add(e.attendedAt.slice(0, 4)))
    return Array.from(set).sort((a, b) => +b - +a)
  }, [allEvents])

  const filtered = allEvents.filter((e) => {
    if (onlyPending && !e.pending) return false
    if (genreFilter !== "all" && !e.genre.toLowerCase().startsWith(genreFilter.toLowerCase()))
      return false
    if (yearFilter !== "all" && !e.attendedAt.startsWith(yearFilter)) return false
    return true
  })

  const sorted = [...filtered].sort((a, b) => {
    if (sort === "rating") return b.userRating - a.userRating
    if (sort === "points") return b.pointsEarned - a.pointsEarned
    return +new Date(b.attendedAt) - +new Date(a.attendedAt)
  })

  const grouped = useMemo(() => {
    const map = new Map<string, AttendedEvent[]>()
    sorted.forEach((e) => {
      const d = new Date(e.attendedAt + "T00:00:00")
      const key = `${MONTHS_ES[d.getMonth()]} ${d.getFullYear()}`
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(e)
    })
    return Array.from(map.entries())
  }, [sorted])

  const uniqueVenues = useMemo(() => {
    const map = new Map<string, number>()
    allEvents.forEach((e) => e.venue && map.set(e.venue, (map.get(e.venue) || 0) + 1))
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1])
  }, [allEvents])

  if (loading) {
    return (
      <EditorialShell>
        <EditorialBackLink href="/perfil" label="Perfil" />
        <SkeletonBlock className="h-64" />
      </EditorialShell>
    )
  }

  return (
    <EditorialShell>
      <EditorialBackLink href="/perfil" label="Perfil" />

      {/* Resumen */}
      <section className="mb-10">
        <SectionHeading compact index="01" title="Resumen" />
        <div className="grid grid-cols-2 gap-px border border-black bg-black sm:grid-cols-4">
          <StatCard label="Asistidos" value={totalEvents.toString()} suffix="eventos" />
          <StatCard label="Nota media" value={avgRating.toFixed(1)} suffix="/ 5" />
          <StatCard label="Puntos" value={totalPoints.toString()} suffix="pts" />
          <StatCard label="Género top" value={insights?.favGenre ?? "—"} suffix="" />
        </div>
        {insights && (
          <div className="mt-4 grid gap-px border border-black bg-black sm:grid-cols-3">
            <InsightCard
              icon={TrendingUp}
              label="Más exigente con"
              value={insights.mostDemanding.label}
              hint={`Media ${insights.mostDemanding.avg.toFixed(1)} / 5`}
            />
            <InsightCard
              icon={Building2}
              label="Sala favorita"
              value={insights.favVenue?.name ?? "—"}
              hint={insights.favVenue ? `${insights.favVenue.visits} visita${insights.favVenue.visits > 1 ? "s" : ""}` : "Sin datos de sala"}
            />
            <InsightCard
              icon={Award}
              label="Reseñas"
              value={`${reviewed.length} ${reviewed.length === 1 ? "reseña" : "reseñas"}`}
              hint={pending.length > 0 ? `${pending.length} por valorar` : "Todo valorado"}
            />
          </div>
        )}
      </section>

      <YearInNights index="02" />

      {/* Historial: filtros + orden */}
      <SectionHeading compact index="03" title="Historial de asistencia" />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setFiltersOpen((v) => !v)}
          className={editorialTabClass(filtersOpen || genreFilter !== "all" || yearFilter !== "all")}
        >
          [ Filtros ]
        </button>
        {pending.length > 0 && (
          <SortButton active={onlyPending} onClick={() => setOnlyPending((v) => !v)}>Por valorar ({pending.length})</SortButton>
        )}
        <SortButton active={sort === "recent"} onClick={() => setSort("recent")}>Recientes</SortButton>
        <SortButton active={sort === "rating"} onClick={() => setSort("rating")}>Mejor nota</SortButton>
        <SortButton active={sort === "points"} onClick={() => setSort("points")}>Más puntos</SortButton>
      </div>

        {/* Panel de filtros */}
        {filtersOpen && (
          <section className="mb-6 border border-black bg-white p-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
                  Género
                </p>
                <div className="flex flex-wrap gap-2">
                  <Chip active={genreFilter === "all"} onClick={() => setGenreFilter("all")}>
                    Todos
                  </Chip>
                  {availableGenres.map((g) => (
                    <Chip key={g} active={genreFilter === g} onClick={() => setGenreFilter(g)}>
                      {g}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
                  Año
                </p>
                <div className="flex flex-wrap gap-2">
                  <Chip active={yearFilter === "all"} onClick={() => setYearFilter("all")}>
                    Todos
                  </Chip>
                  {availableYears.map((y) => (
                    <Chip key={y} active={yearFilter === y} onClick={() => setYearFilter(y)}>
                      {y}
                    </Chip>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Timeline agrupada */}
        <section>
          {failed ? (
            <EmptyBlock title="No se pudo cargar" description="Revisa tu conexión y vuelve a entrar." />
          ) : allEvents.length === 0 ? (
            <div className="space-y-4">
              <EmptyBlock title="Sin eventos" description="Los conciertos a los que vayas aparecerán aquí cuando empiecen." />
              <Link href="/feed" className={`${EDITORIAL_BTN_INVERSE} w-full`}>
                [ Descubrir eventos -&gt; ]
              </Link>
            </div>
          ) : grouped.length === 0 ? (
            <EmptyState onReset={() => { setGenreFilter("all"); setYearFilter("all"); setOnlyPending(false) }} />
          ) : (
            <div className="space-y-10">
              {grouped.map(([month, events]) => (
                <div key={month}>
                  <h3 className="mb-4 border-b border-black pb-1 font-mono text-xs! font-bold uppercase tracking-[0.2em] text-black">
                    <span className="text-[#c42e00]">{"//"}</span> {month}
                  </h3>
                  <div className="space-y-4">
                    {events.map((event) => (
                      <HistoryCard key={event.id} event={event} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      {/* Salas visitadas */}
      {uniqueVenues.length > 0 && (
        <section className="mt-16">
          <SectionHeading compact index="04" title="Salas visitadas" />
          <div className="grid gap-px border border-black bg-black sm:grid-cols-2 lg:grid-cols-3">
            {uniqueVenues.map(([venue, visits]) => (
              <div key={venue} className="flex items-center gap-3 bg-white p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-black">
                  <MapPin className="h-4 w-4 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-sans text-sm font-black uppercase text-black">{venue}</p>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
                    {visits} visita{visits > 1 ? "s" : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

    </EditorialShell>
  )
}

// ── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, suffix }: { label: string; value: string; suffix: string }) {
  return (
    <div className="bg-white p-4">
      <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">{label}</p>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="truncate font-sans text-3xl font-black uppercase tracking-tighter text-black">{value}</span>
        {suffix && <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">{suffix}</span>}
      </div>
    </div>
  )
}

// ── Insight Card ─────────────────────────────────────────────────────────────

function InsightCard({
  icon: Icon, label, value, hint,
}: {
  icon: React.ElementType; label: string; value: string; hint: string
}) {
  return (
    <div className="bg-white p-4">
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-[#c42e00]" />
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">{label}</p>
      </div>
      <p className="mt-2 truncate font-sans text-lg font-black uppercase text-black">{value}</p>
      <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">{hint}</p>
    </div>
  )
}

// ── Chip ─────────────────────────────────────────────────────────────────────

function Chip({ active, onClick, children }: {
  active: boolean; onClick: () => void; children: React.ReactNode
}) {
  return (
    <button onClick={onClick} className={editorialTabClass(active)}>
      {children}
    </button>
  )
}

// ── Sort Button ──────────────────────────────────────────────────────────────

function SortButton({ active, onClick, children }: {
  active: boolean; onClick: () => void; children: React.ReactNode
}) {
  return (
    <button onClick={onClick} className={editorialTabClass(active)}>
      {children}
    </button>
  )
}

// ── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="space-y-4">
      <EmptyBlock title="Sin resultados" description="Prueba a cambiar los filtros o descubre nuevos eventos." />
      <div className="flex gap-2">
        <button onClick={onReset} className={`${EDITORIAL_BTN} flex-1`}>
          [ Limpiar filtros ]
        </button>
        <Link href="/feed" className={`${EDITORIAL_BTN_INVERSE} flex-1`}>
          [ Descubrir ]
        </Link>
      </div>
    </div>
  )
}

// ── Tarjeta del historial ────────────────────────────────────────────────────

/** Toda la tarjeta abre la ficha del concierto; sin valorar, añade el acceso directo a la nota. */
function HistoryCard({ event }: { event: AttendedEvent }) {
  return (
    <article className={`bg-white ${event.pending ? "border-2 border-black" : "border border-black"}`}>
      <Link
        href={`/events/${event.eventId}`}
        className="group grid grid-cols-[84px_minmax(0,1fr)_auto] items-center gap-3 pr-3 transition-colors hover:bg-black hover:text-white"
      >
        <span className="relative h-[104px] overflow-hidden bg-black">
          <Poster image={event.imageUrl || null} name={event.title} width={240} />
        </span>
        <span className="min-w-0 font-sans">
          <span className="line-clamp-3 text-[17px] font-black uppercase leading-[1.1] [overflow-wrap:anywhere]">{event.title}</span>
          <span className="mt-1.5 block text-[13px] text-black/65 group-hover:text-white/75">
            {[fmtDay(event.date), event.venue].filter(Boolean).join(", ")}
          </span>
        </span>
        <span className="text-right font-sans">
          <span className="block text-3xl font-black leading-none">
            <span className="sr-only">{event.reviewId ? "Tu nota: " : event.pending ? "Sin valorar" : "No entraste"}</span>
            <span aria-hidden={!event.reviewId}>{event.reviewId ? event.userRating : event.pending ? "?" : "—"}</span>
          </span>
          {event.communityAvg > 0 && (
            <span className="mt-1 block text-xs text-black/65 group-hover:text-white/75">Media {decimal(event.communityAvg)}</span>
          )}
        </span>
      </Link>
      {event.pending && (
        <Link
          href={`/my-events/${event.id}/review`}
          className="flex min-h-12 items-center justify-center border-t-2 border-black bg-[#FF3B00] px-4 font-mono text-[13px] font-bold uppercase tracking-wider text-black transition-colors hover:bg-black hover:text-white"
        >
          Valorar, +50 puntos
        </Link>
      )}
    </article>
  )
}
