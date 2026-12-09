"use client"

import { useEffect, useState } from "react"
import { Pencil, Music2, ChevronDown } from "lucide-react"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"

// ── Helpers ──────────────────────────────────────────────────────────────────

const TIER_ORDER = ["FREE", "PREMIUM"]

function getNextTier(tier: string): string | null {
  const idx = TIER_ORDER.indexOf(tier.toUpperCase())
  if (idx === -1 || idx === TIER_ORDER.length - 1) return null
  return TIER_ORDER[idx + 1]
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase()
}

// ── Props ───────────────────────────────────────────────────────────────────

interface TierCardProps {
  tier: string
  currentPoints: number
  nextTierPoints: number
  userName?: string
  userAvatarUrl?: string
  eventsCount?: number
  avgRating?: number
  pointsThisMonth?: number
  followersCount?: number
  followingCount?: number
  musicGenres?: string[]
  onEditProfile?: () => void
  onEditGenres?: () => void
  onShowFollowers?: () => void
  onShowFollowing?: () => void
}

// ── Componente ──────────────────────────────────────────────────────────────

export function TierCard({
  tier,
  currentPoints,
  nextTierPoints,
  userName = "Tú",
  userAvatarUrl,
  eventsCount = 0,
  avgRating = 0,
  pointsThisMonth = 0,
  followersCount,
  followingCount,
  musicGenres = [],
  onEditProfile,
  onEditGenres,
  onShowFollowers,
  onShowFollowing,
}: TierCardProps) {
  const target = Math.min((currentPoints / nextTierPoints) * 100, 100)
  const pointsRemaining = Math.max(nextTierPoints - currentPoints, 0)
  const nextTier = getNextTier(tier)

  const [animatedPct, setAnimatedPct] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setAnimatedPct(target), 120)
    return () => clearTimeout(t)
  }, [target])

  const [genresExpanded, setGenresExpanded] = useState(false)
  const visibleGenres = genresExpanded ? musicGenres : musicGenres.slice(0, 3)
  const hiddenGenresCount = musicGenres.length - visibleGenres.length

  return (
    <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white p-6 transition-all hover:shadow-lg">

      {/* ── Fila principal: avatar + nombre + editar ── */}
      <div className="flex items-center gap-4">

        {/* Avatar */}
        <Avatar className="h-20 w-20 shrink-0 border-2 border-gray-200">
          <AvatarImage src={userAvatarUrl} alt={userName} className="object-cover grayscale" />
          <AvatarFallback className="bg-black text-xl font-black text-white">
            {initials(userName)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{tier}</p>
          <p className="truncate text-2xl font-black text-black">{userName}</p>
        </div>

        {onEditProfile && (
          <button
            onClick={onEditProfile}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-black transition-colors hover:border-black"
          >
            <Pencil className="h-3 w-3" />
            Editar
          </button>
        )}
      </div>

      {/* ── Stats grid — un único sitio para todos los números del usuario ── */}
      <div
        className={`mt-5 grid overflow-hidden rounded-2xl border border-gray-100 bg-gray-50 ${
          followersCount != null && followingCount != null
            ? "grid-cols-2 gap-px bg-gray-100 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-gray-100 sm:bg-gray-50"
            : "grid-cols-3 divide-x divide-gray-100"
        }`}
      >
        <StatItem value={eventsCount.toString()} label="Eventos" />
        <StatItem
          value={avgRating > 0 ? avgRating.toFixed(1) + "★" : "—"}
          label="Media"
        />
        {followersCount != null && followingCount != null ? (
          <>
            <StatItem value={followersCount.toString()} label="Seguidores" onClick={onShowFollowers} />
            <StatItem value={followingCount.toString()} label="Siguiendo" onClick={onShowFollowing} />
          </>
        ) : (
          <StatItem value={`+${pointsThisMonth}`} label="Pts este mes" />
        )}
      </div>

      {/* ── Barra de progreso ── */}
      <div className="mt-5 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
          <span className="text-gray-500">Progreso</span>
          <span className="text-black">{currentPoints} / {nextTierPoints} pts</span>
        </div>
        <div className="relative h-3 w-full rounded-full bg-gray-100">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-black transition-all duration-700 ease-out"
            style={{ width: `${animatedPct}%` }}
          />
          <div
            className="absolute top-1/2 h-4 w-4 -translate-y-1/2 -translate-x-1/2 rounded-full border-2 border-white bg-black shadow-md transition-all duration-700 ease-out"
            style={{ left: `${animatedPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-500">
            Te faltan{" "}
            <span className="font-semibold text-black">{pointsRemaining} pts</span>{" "}
            para{" "}
            <span className="font-semibold text-black">{nextTier ?? "el nivel máximo"}</span>
          </p>
          {pointsThisMonth > 0 && followersCount != null && (
            <p className="text-xs font-semibold text-gray-400">+{pointsThisMonth} este mes</p>
          )}
        </div>
      </div>

      {/* ── Géneros musicales ── */}
      {musicGenres.length > 0 && (
        <div className="mt-5 rounded-2xl border border-gray-100 bg-gray-50 px-4 py-3">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Music2 className="h-3 w-3 text-gray-400" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                Géneros favoritos
              </span>
            </div>
            {onEditGenres && (
              <button
                onClick={onEditGenres}
                className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-gray-400 transition-colors hover:text-black"
              >
                <Pencil className="h-2.5 w-2.5" />
                Editar
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleGenres.map((g) => (
              <span
                key={g}
                className="rounded-full bg-black px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white"
              >
                {g}
              </span>
            ))}
            {hiddenGenresCount > 0 && (
              <button
                onClick={() => setGenresExpanded(true)}
                className="flex items-center gap-0.5 rounded-full border border-gray-300 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-gray-500 transition-colors hover:border-black hover:text-black"
              >
                +{hiddenGenresCount}
              </button>
            )}
            {genresExpanded && musicGenres.length > 3 && (
              <button
                onClick={() => setGenresExpanded(false)}
                className="flex items-center gap-0.5 rounded-full border border-gray-300 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-gray-500 transition-colors hover:border-black hover:text-black"
              >
                Ver menos
                <ChevronDown className="h-2.5 w-2.5 rotate-180" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Stat Item ────────────────────────────────────────────────────────────────

function StatItem({ value, label, onClick }: { value: string; label: string; onClick?: () => void }) {
  const Tag = onClick ? "button" : "div"
  return (
    <Tag
      onClick={onClick}
      className={`flex w-full flex-col items-center bg-gray-50 px-1 py-4 text-center ${onClick ? "transition-colors hover:bg-gray-100" : ""}`}
    >
      <span className="text-xl font-black text-black">{value}</span>
      <span className="mt-1 break-words text-[9px] font-bold uppercase leading-tight tracking-widest text-gray-500">
        {label}
      </span>
    </Tag>
  )
}
