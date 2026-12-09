"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  Calendar,
  MapPin,
  Star,
  ArrowRight,
  ChevronDown,
  Mic2,
  Volume2,
  Users,
  Building2,
  ListMusic,
  Camera,
  Sparkles as SparklesIcon,
  Pencil,
  Share2,
  Download,
  X,
  Award,
  TrendingUp,
} from "lucide-react"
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
import { YearInNights } from "@/components/profile/year-in-nights"
import {
  getUserAttendedEvents,
  updateReview,
  type AttendedEventResponse,
} from "@/lib/api/reviews"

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

const ES_MONTHS_SHORT = [
  "ENE","FEB","MAR","ABR","MAY","JUN","JUL","AGO","SEP","OCT","NOV","DIC",
]
const MONTHS_ES = [
  "Enero","Febrero","Marzo","Abril","Mayo","Junio",
  "Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre",
]

function fmtDateDisplay(iso: string): string {
  if (!iso) return "—"
  const d = new Date(iso + "T00:00:00")
  return `${String(d.getDate()).padStart(2,"0")} ${ES_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`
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
  const [editing, setEditing] = useState<AttendedEvent | null>(null)
  const [shareEvent, setShareEvent] = useState<AttendedEvent | null>(null)

  useEffect(() => {
    getUserAttendedEvents()
      .then((data) => setAllEvents(data.map(mapResponse)))
      .catch(() => setAllEvents([]))
      .finally(() => setLoading(false))
  }, [])

  // ── Derivados ───────────────────────────────────────────────────────────
  const reviewed = allEvents.filter((e) => !e.pending)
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
      venueCounts[e.venue] = (venueCounts[e.venue] || 0) + 1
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
      favVenue: { name: favVenue[0], visits: favVenue[1] },
      favGenre: favGenre[0],
    }
  }, [reviewed])

  const availableGenres = useMemo(() => {
    const set = new Set<string>()
    allEvents.forEach((e) => set.add(e.genre.split("/")[0].trim()))
    return Array.from(set)
  }, [allEvents])

  const availableYears = useMemo(() => {
    const set = new Set<string>()
    allEvents.forEach((e) => e.attendedAt && set.add(e.attendedAt.slice(0, 4)))
    return Array.from(set).sort((a, b) => +b - +a)
  }, [allEvents])

  const filtered = reviewed.filter((e) => {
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
    reviewed.forEach((e) => map.set(e.venue, (map.get(e.venue) || 0) + 1))
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1])
  }, [reviewed])

  function handleEditSaved(updated: AttendedEvent) {
    setAllEvents((prev) =>
      prev.map((e) => (e.id === updated.id ? updated : e))
    )
    setEditing(null)
  }

  if (loading) {
    return (
      <EditorialShell>
        <EditorialBackLink href="/perfil" label="Perfil" />
        <SkeletonBlock className="h-64" />
      </EditorialShell>
    )
  }

  const hasPending = pending.length > 0
  const historyIdx = hasPending ? "04" : "03"
  const venuesIdx = hasPending ? "05" : "04"

  return (
    <EditorialShell>
      <div className="mb-6 flex items-center justify-between gap-3">
        <EditorialBackLink href="/perfil" label="Perfil" className="" />
        <button onClick={() => alert("Exportando historial…")} className={`${EDITORIAL_BTN} !px-3 !py-1.5 !text-[10px]`}>
          [ Exportar ]
        </button>
      </div>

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
              value={insights.favVenue.name}
              hint={`${insights.favVenue.visits} visita${insights.favVenue.visits > 1 ? "s" : ""}`}
            />
            <InsightCard
              icon={Award}
              label="Reviews completadas"
              value={`${reviewed.length} reviews`}
              hint="Con comentario y fotos"
            />
          </div>
        )}
      </section>

      <YearInNights index="02" />

      {/* Pendientes de valorar */}
      {hasPending && (
        <section className="mb-10">
          <SectionHeading compact index="03" title="Por valorar" note={`${pending.length} pendiente${pending.length === 1 ? "" : "s"} · +50 pts cada una`} />
          <div className="space-y-3">
            {pending.map((e) => (
              <PendingCard key={e.id} event={e} fmtDate={fmtDateDisplay} />
            ))}
          </div>
        </section>
      )}

      {/* Historial: filtros + orden */}
      <SectionHeading compact index={historyIdx} title="Historial de asistencia" />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setFiltersOpen((v) => !v)}
          className={editorialTabClass(filtersOpen || genreFilter !== "all" || yearFilter !== "all")}
        >
          [ Filtros ]
        </button>
        <SortButton active={sort === "recent"} onClick={() => setSort("recent")}>Recientes</SortButton>
        <SortButton active={sort === "rating"} onClick={() => setSort("rating")}>Mejor nota</SortButton>
        <SortButton active={sort === "points"} onClick={() => setSort("points")}>Más puntos</SortButton>
      </div>

        {/* Panel de filtros */}
        {filtersOpen && (
          <section className="mb-6 border border-black bg-white p-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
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
                <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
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
          {allEvents.length === 0 ? (
            <div className="space-y-4">
              <EmptyBlock title="Sin eventos" description="Compra una entrada para empezar tu historial." />
              <Link href="/feed" className={`${EDITORIAL_BTN_INVERSE} w-full`}>
                [ Descubrir eventos -&gt; ]
              </Link>
            </div>
          ) : grouped.length === 0 ? (
            <EmptyState onReset={() => { setGenreFilter("all"); setYearFilter("all") }} />
          ) : (
            <div className="space-y-10">
              {grouped.map(([month, events]) => (
                <div key={month}>
                  <h3 className="mb-4 border-b border-black pb-1 font-mono text-xs font-bold uppercase tracking-[0.2em] text-black">
                    <span className="text-[#FF3B00]">{"//"}</span> {month}
                  </h3>
                  <div className="space-y-4">
                    {events.map((event) => (
                      <AttendedCard
                        key={event.id}
                        event={event}
                        fmtDate={fmtDateDisplay}
                        onEdit={() => setEditing(event)}
                        onShare={() => setShareEvent(event)}
                      />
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
          <SectionHeading compact index={venuesIdx} title="Salas visitadas" />
          <div className="grid gap-px border border-black bg-black sm:grid-cols-2 lg:grid-cols-3">
            {uniqueVenues.map(([venue, visits]) => (
              <div key={venue} className="flex items-center gap-3 bg-white p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-black">
                  <MapPin className="h-4 w-4 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-sans text-sm font-black uppercase text-black">{venue}</p>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                    {visits} visita{visits > 1 ? "s" : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {editing && (
        <EditReviewModal
          event={editing}
          onClose={() => setEditing(null)}
          onSaved={handleEditSaved}
        />
      )}
      {shareEvent && (
        <ShareReviewModal event={shareEvent} onClose={() => setShareEvent(null)} />
      )}
    </EditorialShell>
  )
}

// ── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, suffix }: { label: string; value: string; suffix: string }) {
  return (
    <div className="bg-white p-4">
      <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">{label}</p>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="truncate font-sans text-3xl font-black uppercase tracking-tighter text-black">{value}</span>
        {suffix && <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">{suffix}</span>}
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
        <Icon className="h-3.5 w-3.5 text-[#FF3B00]" />
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">{label}</p>
      </div>
      <p className="mt-2 truncate font-sans text-lg font-black uppercase text-black">{value}</p>
      <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">{hint}</p>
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

// ── Pending Card ─────────────────────────────────────────────────────────────

function PendingCard({
  event, fmtDate,
}: {
  event: AttendedEvent; fmtDate: (d: string) => string
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-2 border-dashed border-black bg-white p-4 transition-colors hover:bg-[#F4F1EA]">
      <div className="relative h-16 w-16 shrink-0 overflow-hidden border border-black">
        {event.imageUrl ? (
          <Image src={event.imageUrl} alt={event.title} fill className="object-cover grayscale" />
        ) : (
          <div className="h-full w-full bg-black/5" />
        )}
      </div>
      <div className="min-w-0 flex-1 basis-40">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
          {fmtDate(event.date)}
        </p>
        <p className="line-clamp-2 font-sans text-sm font-black uppercase tracking-tight text-black">{event.title}</p>
        {event.venue && (
          <p className="truncate font-mono text-[11px] font-bold uppercase tracking-widest text-black/50">{"//"} {event.venue}</p>
        )}
      </div>
      <Link
        href={`/my-events/${event.id}/review`}
        className="flex w-full shrink-0 items-center justify-center gap-1.5 border-2 border-black bg-black px-3 py-2 sm:w-auto font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
      >
        [ VALORAR ]
        <span className="bg-white px-1.5 py-0.5 text-[9px] font-black text-black">
          +50 pts
        </span>
      </Link>
    </div>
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

// ── Attended Event Card ──────────────────────────────────────────────────────

function AttendedCard({
  event, fmtDate, onEdit, onShare,
}: {
  event: AttendedEvent
  fmtDate: (d: string) => string
  onEdit: () => void
  onShare: () => void
}) {
  const [open, setOpen] = useState(false)
  const diff = event.userRating - event.communityAvg
  const diffLabel = diff > 0.2 ? "Por encima" : diff < -0.2 ? "Por debajo" : "En línea"

  return (
    <article className="group border border-black bg-white transition-colors hover:bg-[#F4F1EA]">
      <div className="flex flex-col sm:flex-row">
        <div className="relative h-40 w-full shrink-0 border-b border-black bg-black/5 sm:h-auto sm:w-48 sm:border-b-0 sm:border-r">
          {event.imageUrl ? (
            <Image src={event.imageUrl} alt={event.title} fill className="object-cover grayscale" />
          ) : (
            <div className="h-full w-full bg-black/5" />
          )}
          <span className="absolute left-0 top-0 bg-white px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
            ASISTIDO
          </span>
          <div className="absolute right-0 top-0 flex flex-col items-end gap-1.5">
            {event.photoUrl && (
              <span className="flex items-center gap-1 bg-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                <Camera className="h-3 w-3" />
                FOTO
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                {"//"} {event.genre}
              </p>
              <h3 className="mt-1 font-sans text-xl font-black uppercase leading-tight tracking-tight text-black">
                {event.title}
              </h3>
            </div>
            <div className="shrink-0 border border-black px-3 py-2 text-right">
              <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/50">
                TU NOTA
              </p>
              <div className="mt-0.5 flex items-center justify-end gap-1">
                <Star className="h-4 w-4 fill-[#FF3B00] text-[#FF3B00]" />
                <span className="font-mono text-lg font-black text-black">{event.userRating}</span>
              </div>
            </div>
          </div>

          <div className="space-y-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            <p className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-black" />
              <span>{fmtDate(event.date)}</span>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-black" />
              <span>{event.venue}</span>
            </p>
          </div>

          <ComparatorBar userValue={event.userRating} communityValue={event.communityAvg} />

          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 bg-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
              <SparklesIcon className="h-3 w-3" />
              +{event.pointsEarned} pts
            </span>
            <span className="border border-black bg-white px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
              {diffLabel}
            </span>
          </div>

          <div className="mt-auto flex items-center justify-between gap-2 border-t border-black pt-3">
            <button
              onClick={() => setOpen((v) => !v)}
              className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#FF3B00]"
              aria-expanded={open}
            >
              {open ? "[ OCULTAR ]" : "[ VER MI VALORACIÓN ]"}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
              />
            </button>
            <Link
              href={`/my-events/recap/${event.eventId}`}
              className="flex items-center gap-1 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#FF3B00]"
            >
              [ VER EVENTO <ArrowRight className="h-4 w-4" /> ]
            </Link>
          </div>
        </div>
      </div>

      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <ReviewDetails event={event} onEdit={onEdit} onShare={onShare} />
        </div>
      </div>
    </article>
  )
}

// ── Comparator Bar ───────────────────────────────────────────────────────────

function ComparatorBar({ userValue, communityValue }: {
  userValue: number; communityValue: number
}) {
  const userPct = (userValue / 5) * 100
  const commPct = (communityValue / 5) * 100
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-widest">
        <span className="text-black">TÚ {userValue.toFixed(1)}</span>
        <span className="text-black/50">COMUNIDAD {communityValue.toFixed(1)}</span>
      </div>
      <div className="relative h-2 w-full border border-black bg-white">
        <div
          className="absolute inset-y-0 left-0 bg-black"
          style={{ width: `${userPct}%` }}
        />
        <div
          className="absolute top-1/2 h-4 w-0.5 -translate-y-1/2 bg-[#FF3B00]"
          style={{ left: `${commPct}%` }}
        />
      </div>
    </div>
  )
}

// ── Review Details ───────────────────────────────────────────────────────────

function ReviewDetails({ event, onEdit, onShare }: {
  event: AttendedEvent; onEdit: () => void; onShare: () => void
}) {
  return (
    <div className="border-t border-black bg-[#F4F1EA] p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
          Tu valoración detallada
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={onShare}
            className={`${EDITORIAL_BTN} !px-2.5 !py-1 !text-[10px]`}
          >
            <Share2 className="h-3 w-3" />
            Compartir
          </button>
          <button
            onClick={onEdit}
            className={`${EDITORIAL_BTN} !px-2.5 !py-1 !text-[10px]`}
          >
            <Pencil className="h-3 w-3" />
            Editar
          </button>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {CATEGORY_META.map(({ key, label, icon: Icon }) => (
          <div
            key={key}
            className="flex items-center justify-between gap-3 border border-black bg-white px-3 py-2.5"
          >
            <div className="flex items-center gap-2">
              <Icon className="h-3.5 w-3.5 text-black" />
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-black">{label}</span>
            </div>
            <StarRow value={event.ratings[key]} />
          </div>
        ))}
      </div>

      {event.comment && (
        <div className="mt-4 border border-black bg-white p-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
            Tu comentario
          </p>
          <p className="mt-1.5 font-mono text-sm leading-relaxed text-black">
            &ldquo;{event.comment}&rdquo;
          </p>
        </div>
      )}

      {event.photoUrl && (
        <div className="mt-4">
          <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
            Tu foto
          </p>
          <div className="relative h-40 w-full overflow-hidden border border-black sm:w-64">
            <Image
              src={event.photoUrl}
              alt={`Foto de ${event.title}`}
              fill
              className="object-cover grayscale"
            />
          </div>
        </div>
      )}
    </div>
  )
}

// ── Star Row ─────────────────────────────────────────────────────────────────

function StarRow({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${
            i <= value ? "fill-black text-black" : "fill-black/10 text-black/10"
          }`}
        />
      ))}
    </div>
  )
}

// ── Edit Review Modal ────────────────────────────────────────────────────────

function EditReviewModal({
  event, onClose, onSaved,
}: {
  event: AttendedEvent
  onClose: () => void
  onSaved: (updated: AttendedEvent) => void
}) {
  const [comment, setComment] = useState(event.comment ?? "")
  const [ratings, setRatings] = useState(event.ratings)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (!event.reviewId) return
    setSaving(true)
    try {
      await updateReview(event.reviewId, {
        artistRating: ratings.artista,
        soundRating: ratings.sonido,
        ambienceRating: ratings.ambiente,
        venueRating: ratings.sala,
        setlistRating: ratings.repertorio,
        comment: comment || undefined,
      })
      onSaved({
        ...event,
        ratings,
        comment: comment || undefined,
        userRating: Math.round(
          (ratings.artista + ratings.sonido + ratings.ambiente +
           ratings.sala + ratings.repertorio) / 5
        ),
      })
    } catch {
      // keep modal open on error
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto border-2 border-black bg-[#F4F1EA] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center border border-black bg-white hover:bg-black hover:text-white"
        >
          <X className="h-4 w-4 text-black" />
        </button>
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
          {"//"} Editar valoración
        </p>
        <h3 className="mt-1 font-sans text-2xl font-black uppercase leading-tight tracking-tight text-black">{event.title}</h3>
        <p className="mt-1 font-mono text-xs font-bold uppercase tracking-widest text-black/50">{event.venue}</p>

        <div className="mt-6 space-y-2.5">
          {CATEGORY_META.map(({ key, label, icon: Icon }) => (
            <div
              key={key}
              className="flex items-center justify-between gap-3 border border-black bg-white px-3 py-2.5"
            >
              <div className="flex items-center gap-2">
                <Icon className="h-3.5 w-3.5 text-black" />
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-black">{label}</span>
              </div>
              <InteractiveStarRow
                value={ratings[key]}
                onChange={(v) => setRatings({ ...ratings, [key]: v })}
              />
            </div>
          ))}
        </div>

        <div className="mt-5">
          <label className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
            Comentario
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value.slice(0, 300))}
            placeholder="¿Qué fue lo mejor de la noche?"
            rows={4}
            className="mt-2 w-full resize-none border border-black bg-white p-3 font-mono text-sm text-black outline-none placeholder:text-black/30 focus:bg-[#F4F1EA]"
          />
          <p className="mt-1 text-right font-mono text-[10px] font-bold text-black/40">
            {comment.length}/300
          </p>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button onClick={onClose} className={EDITORIAL_BTN}>
            Cancelar
          </button>
          <button onClick={handleSave} disabled={saving} className={EDITORIAL_BTN_INVERSE}>
            {saving ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </div>
    </div>
  )
}

function InteractiveStarRow({ value, onChange }: {
  value: number; onChange: (v: number) => void
}) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} onClick={() => onChange(i)} type="button">
          <Star
            className={`h-4 w-4 transition-colors ${
              i <= value ? "fill-black text-black" : "fill-black/10 text-black/10"
            }`}
          />
        </button>
      ))}
    </div>
  )
}

// ── Share Review Modal ───────────────────────────────────────────────────────

function ShareReviewModal({ event, onClose }: {
  event: AttendedEvent; onClose: () => void
}) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm overflow-hidden border-2 border-black bg-[#F4F1EA]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center border border-white/60 bg-black/60 hover:bg-[#FF3B00]"
        >
          <X className="h-4 w-4 text-white" />
        </button>
        <div className="relative aspect-[4/5] overflow-hidden bg-black">
          {event.imageUrl && (
            <Image
              src={event.imageUrl}
              alt={event.title}
              fill
              className="object-cover opacity-40 grayscale"
            />
          )}
          <div className="relative flex h-full flex-col justify-between p-6 text-white">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/70">
                {"//"} GresK · Review
              </p>
              <h3 className="mt-2 font-sans text-3xl font-black uppercase leading-[0.9] tracking-tighter">{event.title}</h3>
              <p className="mt-1 font-mono text-xs font-bold uppercase tracking-widest text-white/80">{event.venue}</p>
            </div>
            <div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star
                    key={i}
                    className={`h-6 w-6 ${
                      i <= event.userRating ? "fill-white text-white" : "text-white/30"
                    }`}
                  />
                ))}
                <span className="ml-2 text-3xl font-black">{event.userRating}</span>
                <span className="text-lg font-bold text-white/60">/5</span>
              </div>
              {event.comment && (
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-white/90">
                  &ldquo;{event.comment}&rdquo;
                </p>
              )}
              <p className="mt-4 font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">
                gresk.app
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 p-4">
          <button onClick={onClose} className={EDITORIAL_BTN}>
            Cerrar
          </button>
          <button onClick={() => alert("Imagen descargada")} className={EDITORIAL_BTN_INVERSE}>
            <Download className="h-3 w-3" />
            Descargar
          </button>
        </div>
      </div>
    </div>
  )
}
