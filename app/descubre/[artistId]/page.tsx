"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { ExternalLink, Heart, Music2 } from "lucide-react"
import { AuthModal } from "@/components/auth/auth-modal"
import { ProfileSwipeTabs } from "@/components/profile/profile-swipe-tabs"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CHIP,
  EditorialBackLink,
  EditorialShell,
  EmptyBlock,
  SectionHeading,
  SkeletonBlock,
} from "@/components/ui/editorial"
import { useAuth } from "@/lib/auth-context"
import { ApiException } from "@/lib/api/client"
import {
  getArtistDiscoveryDetail,
  getArtistConnections,
  voteBringThem,
  removeBringThemVote,
  getBringThemSummary,
  getBringThemHeatmap,
  getBringThemMe,
  GENRE_LABELS,
  SIZE_TIER_LABELS,
  type ArtistDiscoveryDetailResponse,
  type ArtistConnection,
  type ArtistPastEvent,
  type ArtistRatingBreakdown,
  type MusicGenre,
  type BringThemHeatmapCell,
} from "@/lib/api/discovery"

const TAB_IDS = ["resumen", "eventos", "demanda"] as const

function citySlugToLabel(slug: string): string {
  return slug.split("-").map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(" ")
}

function formatDate(iso: string, withYear = false): string {
  return new Date(iso).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  })
}

export default function ArtistDiscoveryDetailPageWrapper() {
  return (
    <Suspense
      fallback={
        <EditorialShell>
          <SkeletonBlock className="h-64" />
        </EditorialShell>
      }
    >
      <ArtistDiscoveryDetailPage />
    </Suspense>
  )
}

function ArtistDiscoveryDetailPage() {
  const { artistId } = useParams<{ artistId: string }>()
  const router = useRouter()
  const searchParams = useSearchParams()
  const tabParam = searchParams.get("tab")
  const initialTab = TAB_IDS.find((t) => t === tabParam) ?? "resumen"
  const { isLoggedIn } = useAuth()

  const [artist, setArtist] = useState<ArtistDiscoveryDetailResponse | null>(null)
  const [connections, setConnections] = useState<ArtistConnection[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)

  // Bring Them
  const [totalActive, setTotalActive] = useState<number | null>(null)
  const [heatmapCells, setHeatmapCells] = useState<BringThemHeatmapCell[]>([])
  const [demandActive, setDemandActive] = useState(false)
  const [demandLoading, setDemandLoading] = useState(false)
  const [voteError, setVoteError] = useState<string | null>(null)
  const [myCityLabel, setMyCityLabel] = useState<string | null>(null)
  const [myCityActiveCount, setMyCityActiveCount] = useState<number | null>(null)

  useEffect(() => {
    setLoading(true)
    setNotFound(false)
    Promise.all([
      getArtistDiscoveryDetail(artistId).catch(() => null),
      getArtistConnections(artistId).catch(() => []),
      getBringThemSummary(artistId).catch(() => null),
      getBringThemHeatmap(artistId, { limit: 6 }).catch(() => null),
    ])
      .then(([detail, conns, summary, heatmap]) => {
        if (!detail) {
          setNotFound(true)
          return
        }
        setArtist(detail)
        setConnections(conns)
        setTotalActive(summary?.totalActive ?? detail.greskDemandCount)
        setHeatmapCells(heatmap?.cells ?? [])
      })
      .finally(() => setLoading(false))
  }, [artistId])

  useEffect(() => {
    if (!isLoggedIn) {
      setDemandActive(false)
      setMyCityLabel(null)
      setMyCityActiveCount(null)
      return
    }
    getBringThemMe(artistId)
      .then((me) => {
        setDemandActive(me.demandedByMe)
        setMyCityLabel(me.myCitySlug ? citySlugToLabel(me.myCitySlug) : null)
        setMyCityActiveCount(me.myCityActiveCount)
      })
      .catch(() => {})
  }, [artistId, isLoggedIn])

  async function handleDemandClick() {
    if (!isLoggedIn) {
      setAuthOpen(true)
      return
    }
    setDemandLoading(true)
    setVoteError(null)
    try {
      if (demandActive) {
        await removeBringThemVote(artistId)
        setDemandActive(false)
        setTotalActive((n) => (n != null ? Math.max(0, n - 1) : n))
        setMyCityActiveCount((n) => (n != null ? Math.max(0, n - 1) : n))
      } else {
        const res = await voteBringThem(artistId, "ARTIST_PROFILE")
        setDemandActive(res.active)
        setTotalActive(res.totalActive)
        setMyCityLabel(res.cityDisplayName)
        setMyCityActiveCount(res.myCityActiveCount)
      }
    } catch (err) {
      if (err instanceof ApiException && err.status === 429) {
        setVoteError("Has alcanzado el límite diario de votos. Inténtalo mañana.")
      } else if (err instanceof ApiException && err.status === 409) {
        setVoteError("Este artista ya está consolidado y no participa en Bring Them.")
      } else {
        setVoteError("No se ha podido registrar tu voto. Inténtalo de nuevo.")
      }
    } finally {
      setDemandLoading(false)
    }
  }

  if (loading) {
    return (
      <EditorialShell>
        <SkeletonBlock className="h-8 w-40" />
        <div className="mt-6 space-y-4">
          <SkeletonBlock className="h-64" />
          <SkeletonBlock className="h-12" />
          <SkeletonBlock className="h-48" />
        </div>
      </EditorialShell>
    )
  }

  if (notFound || !artist) {
    return (
      <EditorialShell>
        <EditorialBackLink href="/explora" label="VOLVER A EXPLORA" />
        <EmptyBlock title="Artista no encontrado" description="Puede que haya sido retirado o que el enlace sea incorrecto." />
      </EditorialShell>
    )
  }

  const demandCount = totalActive ?? artist.greskDemandCount
  const pastEvents = artist.pastEvents ?? []

  return (
    <EditorialShell>
      <EditorialBackLink href="/explora" label="EXPLORA" />

      <article className="border border-black bg-white">
        {/* Cabecera inversa: imagen + tier + nombre */}
        <div className="flex items-center gap-4 border-b border-black bg-black px-4 py-4">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden border-2 border-white bg-white sm:h-28 sm:w-28">
            {artist.imageAssetId ? (
              <Image src={artist.imageAssetId} alt={artist.name} fill className="object-cover grayscale" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Music2 className="h-8 w-8 text-black/30" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-block bg-[#FF3B00] px-2 py-1 font-mono text-[11px] font-black uppercase tracking-widest text-black">
              [ {SIZE_TIER_LABELS[artist.sizeTier]} ]
            </span>
            <h1 className="mt-2 line-clamp-2 break-words font-sans text-2xl font-black uppercase leading-tight text-white sm:text-4xl">
              {artist.name}
            </h1>
            <p className="mt-1 font-mono text-[11px] font-bold uppercase tracking-widest text-white/60">
              {"//"} {artist.origin}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-px border-b border-black bg-black">
          <Stat value={artist.greskScore.toFixed(1)} label="Score" />
          <Stat value={artist.avgRating > 0 ? `${artist.avgRating.toFixed(1)}★` : "—"} label="Nota" />
          <Stat value={String(artist.greskReviewCount)} label="Reseñas" />
          <Stat value={String(demandCount)} label="Demanda" />
        </div>

        {/* Géneros + acciones */}
        <div className="space-y-4 px-4 py-4">
          {artist.genres.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {artist.genres.map((g) => (
                <span key={g} className={EDITORIAL_CHIP}>
                  {GENRE_LABELS[g as MusicGenre] ?? g}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleDemandClick}
              disabled={demandLoading}
              aria-pressed={demandActive}
              className={demandActive ? EDITORIAL_BTN_INVERSE : EDITORIAL_BTN}
            >
              <Heart className={`h-3.5 w-3.5 ${demandActive ? "fill-white" : ""}`} />
              {demandActive ? "[ YA LO PIDES ]" : "[ QUIERO QUE VENGA ]"}
            </button>
            {artist.spotifyUrl && (
              <a href={artist.spotifyUrl} target="_blank" rel="noopener noreferrer" className={EDITORIAL_BTN}>
                SPOTIFY <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {voteError ? (
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">{voteError}</p>
          ) : (
            myCityLabel &&
            myCityActiveCount != null && (
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                {myCityActiveCount} {myCityActiveCount === 1 ? "persona" : "personas"} en {myCityLabel} también lo piden
              </p>
            )
          )}
        </div>
      </article>

      <p className="mt-3 font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
        Solo {artist.knownByCount} {artist.knownByCount === 1 ? "persona conoce" : "personas conocen"} a este artista en
        GresK todavía.
      </p>

      <div className="mt-6">
        <ProfileSwipeTabs
          initialId={initialTab}
          onChange={(id) =>
            router.replace(id === "resumen" ? `/descubre/${artistId}` : `/descubre/${artistId}?tab=${id}`, {
              scroll: false,
            })
          }
          tabs={[
            {
              id: "resumen",
              label: "Resumen",
              content: <SummaryTab artist={artist} connections={connections} />,
            },
            {
              id: "eventos",
              label: `Eventos${pastEvents.length ? ` (${pastEvents.length})` : ""}`,
              content: <EventsTab artist={artist} events={pastEvents} />,
            },
            {
              id: "demanda",
              label: "Demanda",
              content: (
                <DemandTab
                  artistName={artist.name}
                  cells={heatmapCells}
                  total={demandCount}
                  myCityLabel={myCityLabel}
                  myCityActiveCount={myCityActiveCount}
                />
              ),
            },
          ]}
        />
      </div>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </EditorialShell>
  )
}

// ── Resumen ──────────────────────────────────────────────────────────────────

function SummaryTab({ artist, connections }: { artist: ArtistDiscoveryDetailResponse; connections: ArtistConnection[] }) {
  return (
    <div className="flex flex-col gap-10 pt-6">
      {artist.bio && (
        <section>
          <SectionHeading index="01" title="Sobre el artista" compact />
          <p className="font-sans text-sm leading-relaxed text-black/70">{artist.bio}</p>
        </section>
      )}

      {artist.nextEvent && (
        <section>
          <SectionHeading index="02" title="Próximo evento" compact />
          <Link
            href={`/events/${artist.nextEvent.eventId}`}
            className="group block border border-black bg-white transition-colors hover:bg-black"
          >
            <div className="flex items-end justify-between gap-4 px-4 py-4">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">
                  {formatDate(artist.nextEvent.eventDate, true)}
                </p>
                <h3 className="mt-1 font-sans text-xl font-black uppercase leading-tight text-black group-hover:text-white">
                  {artist.nextEvent.title}
                </h3>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/50 group-hover:text-white/60">
                  {artist.nextEvent.venue} · {artist.nextEvent.city}
                </p>
              </div>
              <span className="shrink-0 font-mono text-xs font-bold uppercase tracking-widest text-black group-hover:text-white">
                [ VER -&gt; ]
              </span>
            </div>
          </Link>
        </section>
      )}

      <section>
        <SectionHeading
          index={artist.nextEvent ? "03" : "02"}
          title="Qué dice el público"
          note={
            artist.ratingBreakdown?.reviewCount
              ? `${artist.ratingBreakdown.reviewCount} ${artist.ratingBreakdown.reviewCount === 1 ? "reseña" : "reseñas"} · ${artist.greskVerifiedAttendees} asistentes verificados`
              : undefined
          }
          compact
        />
        <RatingBreakdown breakdown={artist.ratingBreakdown} />
      </section>

      {connections.length > 0 && (
        <section>
          <SectionHeading index={artist.nextEvent ? "04" : "03"} title="Conexiones" compact />
          <p className="-mt-2 mb-4 font-mono text-[10px] uppercase tracking-widest text-black/50">
            Quienes reseñaron a {artist.name} también reseñaron a…
          </p>
          <div className="grid grid-cols-2 gap-px border border-black bg-black sm:grid-cols-3">
            {connections.map((c) => (
              <Link
                key={c.artistId}
                href={`/descubre/${c.artistId}`}
                className="group flex items-center gap-3 bg-white p-3 transition-colors hover:bg-black"
              >
                <div className="relative h-12 w-12 shrink-0 overflow-hidden border border-black bg-white">
                  {c.imageAssetId ? (
                    <Image src={c.imageAssetId} alt={c.name} fill className="object-cover grayscale" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Music2 className="h-4 w-4 text-black/30" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-sans text-sm font-black uppercase text-black group-hover:text-white">
                    {c.name}
                  </p>
                  <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/50 group-hover:text-white/60">
                    {c.coReviewCount} co-reseñas
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

const BREAKDOWN_ROWS: { key: keyof Omit<ArtistRatingBreakdown, "reviewCount" | "avgOverall">; label: string }[] = [
  { key: "avgArtist", label: "Directo" },
  { key: "avgSound", label: "Sonido" },
  { key: "avgAmbience", label: "Ambiente" },
  { key: "avgVenue", label: "Recinto" },
  { key: "avgSetlist", label: "Setlist" },
]

function RatingBreakdown({ breakdown }: { breakdown?: ArtistRatingBreakdown }) {
  if (!breakdown || breakdown.reviewCount === 0) {
    return (
      <EmptyBlock
        title="Aún sin valoraciones"
        description="Cuando alguien reseñe un concierto de este artista, verás aquí el desglose."
      />
    )
  }

  const best = BREAKDOWN_ROWS.reduce((a, b) => (breakdown[b.key] > breakdown[a.key] ? b : a))
  // Con todas las dimensiones empatadas no hay "lo mejor" que destacar.
  const hasBest = BREAKDOWN_ROWS.some((r) => breakdown[r.key] < breakdown[best.key])

  return (
    <div className="border border-black bg-white">
      <div className="flex items-end justify-between gap-4 border-b border-black bg-black px-4 py-4 text-white">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/60">Nota global</p>
          <p className="whitespace-nowrap font-mono text-5xl font-black leading-none">
            {breakdown.avgOverall.toFixed(1)}
            <span className="text-lg text-white/50"> / 5</span>
          </p>
        </div>
        {hasBest && (
          <p className="bg-[#FF3B00] px-2 py-1 text-right font-mono text-[11px] font-black uppercase tracking-widest text-black">
            [ LO MEJOR: {best.label} {breakdown[best.key].toFixed(1)} ]
          </p>
        )}
      </div>
      <div className="space-y-3 px-4 py-4">
        {BREAKDOWN_ROWS.map((row) => (
          <RatingBar key={row.key} label={row.label} value={breakdown[row.key]} highlight={hasBest && row.key === best.key} />
        ))}
      </div>
    </div>
  )
}

function RatingBar({ label, value, highlight }: { label: string; value: number; highlight: boolean }) {
  const target = Math.round((value / 5) * 100)
  const [animated, setAnimated] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setAnimated(target), 120)
    return () => clearTimeout(t)
  }, [target])

  return (
    <div>
      <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-widest">
        <span className="text-black">{label}</span>
        <span className={highlight ? "text-[#FF3B00]" : "text-black"}>{value.toFixed(1)}</span>
      </div>
      <div className="mt-1 h-3 w-full border border-black bg-white">
        <div
          className={`h-full transition-all duration-700 ease-out ${highlight ? "bg-[#FF3B00]" : "bg-black"}`}
          style={{ width: `${animated}%` }}
        />
      </div>
    </div>
  )
}

// ── Eventos ──────────────────────────────────────────────────────────────────

function EventsTab({ artist, events }: { artist: ArtistDiscoveryDetailResponse; events: ArtistPastEvent[] }) {
  const byYear = useMemo(() => {
    const groups = new Map<number, ArtistPastEvent[]>()
    for (const e of events) {
      const year = new Date(e.eventDate).getFullYear()
      groups.set(year, [...(groups.get(year) ?? []), e])
    }
    return [...groups.entries()].sort((a, b) => b[0] - a[0])
  }, [events])

  return (
    <div className="flex flex-col gap-10 pt-6">
      {artist.nextEvent && (
        <section>
          <SectionHeading index="01" title="Próximamente" compact />
          <Link
            href={`/events/${artist.nextEvent.eventId}`}
            className="flex items-center justify-between gap-4 border border-black bg-white px-4 py-3 transition-colors hover:bg-black hover:text-white"
          >
            <div className="min-w-0">
              <p className="truncate font-sans text-base font-black uppercase">{artist.nextEvent.title}</p>
              <p className="font-mono text-[10px] uppercase tracking-widest opacity-60">
                {formatDate(artist.nextEvent.eventDate, true)} · {artist.nextEvent.city}
              </p>
            </div>
            <span className="shrink-0 font-mono text-xs font-bold">-&gt;</span>
          </Link>
        </section>
      )}

      <section>
        <SectionHeading
          index={artist.nextEvent ? "02" : "01"}
          title="Ha tocado en"
          note={events.length ? `${events.length} ${events.length === 1 ? "evento" : "eventos"} en GresK` : undefined}
          compact
        />
        {events.length === 0 ? (
          <EmptyBlock
            title="Sin eventos todavía"
            description="Aún no hay conciertos de este artista registrados en GresK."
          />
        ) : (
          <div className="space-y-6">
            {byYear.map(([year, items]) => (
              <div key={year}>
                <p className="mb-2 font-mono text-xs font-black uppercase tracking-[0.3em] text-[#FF3B00]">{year}</p>
                <ul className="border-l-8 border-black pl-4">
                  {items.map((e) => (
                    <li key={e.eventId} className="border-b border-black/15 last:border-b-0">
                      <Link
                        href={`/events/${e.eventId}`}
                        className="group flex items-center justify-between gap-3 py-3 transition-colors hover:bg-white"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                            {formatDate(e.eventDate)} · {e.city}
                          </p>
                          <p className="truncate font-sans text-base font-black uppercase text-black group-hover:text-[#FF3B00]">
                            {e.title}
                          </p>
                          <p className="truncate font-mono text-[10px] uppercase tracking-widest text-black/50">
                            {e.venue}
                          </p>
                        </div>
                        <div className="shrink-0 border border-black bg-white px-2 py-1 text-center">
                          {e.avgOverallRating != null ? (
                            <>
                              <p className="font-mono text-base font-black leading-none">
                                {e.avgOverallRating.toFixed(1)}
                              </p>
                              <p className="mt-0.5 font-mono text-[8px] font-bold uppercase tracking-wider text-black/50">
                                {e.reviewCount} res.
                              </p>
                            </>
                          ) : (
                            <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-black/40">
                              Sin
                              <br />
                              notas
                            </p>
                          )}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

// ── Demanda ──────────────────────────────────────────────────────────────────

function DemandTab({
  artistName,
  cells,
  total,
  myCityLabel,
  myCityActiveCount,
}: {
  artistName: string
  cells: BringThemHeatmapCell[]
  total: number
  myCityLabel: string | null
  myCityActiveCount: number | null
}) {
  return (
    <div className="flex flex-col gap-6 pt-6">
      <SectionHeading
        index="01"
        title="Dónde lo piden"
        note={`${total} ${total === 1 ? "voto" : "votos"} para que ${artistName} venga`}
        compact
      />
      {myCityLabel && myCityActiveCount != null && (
        <div className="border border-black bg-black px-4 py-3 font-mono text-[11px] font-bold uppercase tracking-widest text-white">
          {"//"} En {myCityLabel}: {myCityActiveCount} {myCityActiveCount === 1 ? "persona" : "personas"}
        </div>
      )}
      {cells.length === 0 ? (
        <EmptyBlock
          title="Aún no hay votos"
          description="Sé la primera persona en pedir que venga a tu ciudad."
        />
      ) : (
        <div className="grid grid-cols-1 gap-px border border-black bg-black sm:grid-cols-2">
          {cells.map((cell, i) => (
            <HeatmapCityRow key={cell.citySlug} cell={cell} rank={i + 1} />
          ))}
        </div>
      )}
    </div>
  )
}

function HeatmapCityRow({ cell, rank }: { cell: BringThemHeatmapCell; rank: number }) {
  const pct = Math.round(cell.intensity * 100)
  const [animatedPct, setAnimatedPct] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setAnimatedPct(pct), 120)
    return () => clearTimeout(t)
  }, [pct])

  return (
    <div className="bg-white p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-sans text-sm font-black uppercase text-black">
          <span className="font-mono text-[#FF3B00]">{String(rank).padStart(2, "0")}</span> {cell.displayName}
        </p>
        <p className="font-mono text-lg font-black text-black">{cell.activeCount}</p>
      </div>
      <div className="mt-2 h-3 w-full border border-black bg-white">
        <div className="h-full bg-black transition-all duration-700 ease-out" style={{ width: `${animatedPct}%` }} />
      </div>
      <p className="mt-1.5 font-mono text-[9px] font-bold uppercase tracking-widest text-black/50">
        {cell.votesToNextThreshold != null
          ? `${cell.votesToNextThreshold} votos más para el próximo hito`
          : "Todos los hitos superados"}
      </p>
    </div>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex w-full flex-col items-center bg-white px-1 py-3 text-center">
      <span className="font-mono text-lg font-black text-black sm:text-xl">{value}</span>
      <span className="mt-1 font-mono text-[8px] font-bold uppercase leading-tight tracking-wider text-black/50 sm:text-[9px]">
        {label}
      </span>
    </div>
  )
}
