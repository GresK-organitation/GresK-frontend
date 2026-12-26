"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { CalendarDays, MapPin, Music2, Search } from "lucide-react"
import { searchUsers } from "@/lib/api/social"
import type { UserSearchResult } from "@/lib/api/types/social"
import { getDiscoveryArtists } from "@/lib/api/discovery"
import type { DiscoveryArtistSummaryResponse } from "@/lib/api/types/discovery"
import { getEvents } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { photoUrl } from "@/lib/utils/image"
import { UserRow } from "@/components/fan/social/user-row"
import { FollowUserButton } from "@/components/fan/social/follow-user-button"

type Scope = "all" | "artists" | "events" | "users"

const SCOPES: { value: Scope; label: string }[] = [
  { value: "all", label: "Todo" },
  { value: "artists", label: "Artistas" },
  { value: "events", label: "Conciertos" },
  { value: "users", label: "Usuarios" },
]

// En "Todo" se recorta cada sección para que ninguna tape a las demás.
const PREVIEW_LIMIT = 4

interface Results {
  artists: DiscoveryArtistSummaryResponse[]
  events: EventResponse[]
  users: UserSearchResult[]
}

const EMPTY: Results = { artists: [], events: [], users: [] }

function formatEventDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" })
}

export function GlobalSearch() {
  const [query, setQuery] = useState("")
  const [scope, setScope] = useState<Scope>("all")
  const [results, setResults] = useState<Results>(EMPTY)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  useEffect(() => {
    const q = query.trim()
    if (!q) return
    let cancelled = false
    const t = setTimeout(() => {
      // Cada fuente falla por separado: si una cae, las otras siguen mostrando resultados.
      Promise.all([
        getDiscoveryArtists({ name: q, size: 20 })
          .then((page) => page.content)
          .catch(() => []),
        getEvents({ q, dateFrom: new Date().toISOString(), size: 20 }).catch(() => []),
        searchUsers(q).catch(() => []),
      ]).then(([artists, events, users]) => {
        if (cancelled) return
        setResults({ artists, events, users })
        setLoading(false)
        setSearched(true)
      })
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [query])

  const onQueryChange = (value: string) => {
    setQuery(value)
    const hasQuery = value.trim() !== ""
    setLoading(hasQuery)
    if (!hasQuery) {
      setResults(EMPTY)
      setSearched(false)
    }
  }

  const show = (s: Exclude<Scope, "all">) => scope === "all" || scope === s
  const limit = <T,>(items: T[]) => (scope === "all" ? items.slice(0, PREVIEW_LIMIT) : items)
  const visibleCount =
    (show("artists") ? results.artists.length : 0) +
    (show("events") ? results.events.length : 0) +
    (show("users") ? results.users.length : 0)

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
        <input
          aria-label="Artistas, conciertos o personas"
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Artistas, conciertos o personas…"
          autoFocus
          className="w-full rounded-full border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm font-medium text-black outline-none focus:border-black"
        />
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {SCOPES.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => setScope(s.value)}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold transition-colors ${
              scope === s.value
                ? "border-black bg-black text-white"
                : "border-gray-200 bg-white text-gray-700 hover:border-black"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-8">
        {loading && <p className="py-8 text-center text-sm font-medium text-gray-500">Buscando…</p>}

        {!loading && searched && visibleCount === 0 && (
          <p className="py-8 text-center text-sm font-medium text-gray-500">
            No hay resultados para “{query.trim()}”.
          </p>
        )}

        {!loading && show("artists") && results.artists.length > 0 && (
          <Section title="Artistas" count={results.artists.length} onMore={scope === "all" ? () => setScope("artists") : undefined}>
            {limit(results.artists).map((a) => (
              <ArtistResultRow key={a.artistId} artist={a} />
            ))}
          </Section>
        )}

        {!loading && show("events") && results.events.length > 0 && (
          <Section title="Conciertos" count={results.events.length} onMore={scope === "all" ? () => setScope("events") : undefined}>
            {limit(results.events).map((e) => (
              <EventResultRow key={e.id} event={e} />
            ))}
          </Section>
        )}

        {!loading && show("users") && results.users.length > 0 && (
          <Section title="Usuarios" count={results.users.length} onMore={scope === "all" ? () => setScope("users") : undefined}>
            {limit(results.users).map((r) => (
              <UserRow
                key={r.user.id}
                user={r.user}
                action={
                  <FollowUserButton
                    userId={r.user.id}
                    initialIsFollowing={r.viewerIsFollowing}
                    initialHasPendingRequest={r.viewerHasPendingRequest}
                    size="sm"
                  />
                }
              />
            ))}
          </Section>
        )}
      </div>
    </div>
  )
}

function Section({
  title,
  count,
  onMore,
  children,
}: {
  title: string
  count: number
  onMore?: () => void
  children: React.ReactNode
}) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">{title}</p>
        {onMore && count > PREVIEW_LIMIT && (
          <button type="button" onClick={onMore} className="text-xs font-bold text-black hover:underline">
            Ver los {count}
          </button>
        )}
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  )
}

function ResultThumb({ src, alt, rounded, icon }: { src: string | null; alt: string; rounded: string; icon: React.ReactNode }) {
  return (
    <div className={`relative h-11 w-11 shrink-0 overflow-hidden border border-gray-200 bg-gray-50 ${rounded}`}>
      {src ? (
        <Image src={src} alt={alt} fill sizes="44px" className="object-cover grayscale" />
      ) : (
        <div className="flex h-full w-full items-center justify-center">{icon}</div>
      )}
    </div>
  )
}

function ArtistResultRow({ artist }: { artist: DiscoveryArtistSummaryResponse }) {
  return (
    <Link
      href={`/descubre/${artist.artistId}`}
      className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3 transition-colors hover:border-black"
    >
      <ResultThumb
        src={photoUrl(artist.imageAssetId, { w: 200 })}
        alt={artist.name}
        rounded="rounded-full"
        icon={<Music2 className="h-5 w-5 text-gray-500" />}
      />
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-black">{artist.name}</p>
        {artist.origin && (
          <p className="flex items-center gap-1 truncate text-xs font-medium text-gray-500">
            <MapPin className="h-3 w-3 shrink-0" />
            {artist.origin}
          </p>
        )}
      </div>
    </Link>
  )
}

function EventResultRow({ event }: { event: EventResponse }) {
  const artists = event.artists.map((a) => a.name).join(", ")
  const where = [event.place, event.city].filter(Boolean).join(" · ")
  return (
    <Link
      href={`/events/${event.id}`}
      className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3 transition-colors hover:border-black"
    >
      <ResultThumb
        src={event.coverImageUrl}
        alt={event.title}
        rounded="rounded-xl"
        icon={<CalendarDays className="h-5 w-5 text-gray-500" />}
      />
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-black">{event.title}</p>
        {artists && <p className="truncate text-xs font-medium text-gray-700">{artists}</p>}
        <p className="truncate text-xs font-medium text-gray-500">
          {formatEventDate(event.eventDate)}
          {where && ` · ${where}`}
        </p>
      </div>
    </Link>
  )
}
