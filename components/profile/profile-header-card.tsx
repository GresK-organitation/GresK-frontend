"use client"

import { useEffect, useState } from "react"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { EDITORIAL_BTN } from "@/components/ui/editorial"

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

interface ProfileHeaderCardProps {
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
  onShowEvents?: () => void
  onShowFollowers?: () => void
  onShowFollowing?: () => void
}

export function ProfileHeaderCard({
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
  onShowEvents,
  onShowFollowers,
  onShowFollowing,
}: ProfileHeaderCardProps) {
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

  const hasSocial = followersCount != null && followingCount != null

  return (
    <article className="border border-black bg-white">
      {/* Cabecera inversa: avatar + tier + nombre */}
      <div className="flex items-center gap-4 border-b border-black bg-black px-4 py-4">
        <Avatar className="h-16 w-16 shrink-0 rounded-none sm:h-20 sm:w-20 border-2 border-white">
          <AvatarImage src={userAvatarUrl} alt={userName} className="rounded-none object-cover grayscale" />
          <AvatarFallback className="rounded-none bg-white font-mono text-xl font-black text-black">
            {initials(userName)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <span className="inline-block bg-[#FF3B00] px-2 py-1 font-mono text-[11px] font-black uppercase tracking-widest text-black">
            [ {tier} ]
          </span>
          <p className="mt-2 line-clamp-2 break-words font-sans text-xl font-black uppercase leading-tight text-white sm:text-3xl">
            {userName}
          </p>
        </div>

        {onEditProfile && (
          <button
            onClick={onEditProfile}
            className="shrink-0 border border-white px-3 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-white hover:text-black"
          >
            [ EDITAR ]
          </button>
        )}
      </div>

      {/* Stats — rejilla gap-px como el Pulso de Inicio */}
      <div className={`grid gap-px border-b border-black bg-black ${hasSocial ? "grid-cols-4" : "grid-cols-3"}`}>
        <StatItem value={eventsCount.toString()} label="Eventos" onClick={onShowEvents} />
        <StatItem value={avgRating > 0 ? avgRating.toFixed(1) + "★" : "—"} label="Media" />
        {hasSocial ? (
          <>
            <StatItem value={followersCount.toString()} label="Seguidores" onClick={onShowFollowers} />
            <StatItem value={followingCount.toString()} label="Siguiendo" onClick={onShowFollowing} />
          </>
        ) : (
          <StatItem value={`+${pointsThisMonth}`} label="Pts este mes" />
        )}
      </div>

      {/* Progreso */}
      <div className="space-y-2 border-b border-black px-5 py-4">
        <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-widest">
          <span className="text-black/50">Progreso</span>
          <span className="text-black">{currentPoints} / {nextTierPoints} pts</span>
        </div>
        <div className="h-3 w-full border border-black bg-white">
          <div
            className="h-full bg-black transition-all duration-700 ease-out"
            style={{ width: `${animatedPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between font-mono text-xs">
          <p className="text-black/50">
            Te faltan <span className="font-bold text-black">{pointsRemaining} pts</span> para{" "}
            <span className="font-bold text-black">{nextTier ?? "el nivel máximo"}</span>
          </p>
          {pointsThisMonth > 0 && hasSocial && (
            <p className="font-bold text-[#FF3B00]">+{pointsThisMonth} este mes</p>
          )}
        </div>
      </div>

      {/* Géneros */}
      {musicGenres.length > 0 && (
        <div className="px-5 py-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
              Géneros favoritos
            </span>
            {onEditGenres && (
              <button
                onClick={onEditGenres}
                className="font-mono text-[10px] font-bold uppercase tracking-widest text-black transition-colors hover:text-[#FF3B00]"
              >
                [ EDITAR ]
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleGenres.map((g) => (
              <span
                key={g}
                className="bg-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white"
              >
                {g}
              </span>
            ))}
            {hiddenGenresCount > 0 && (
              <button onClick={() => setGenresExpanded(true)} className={`${EDITORIAL_BTN} !px-2 !py-1 !text-[10px]`}>
                +{hiddenGenresCount}
              </button>
            )}
            {genresExpanded && musicGenres.length > 3 && (
              <button onClick={() => setGenresExpanded(false)} className={`${EDITORIAL_BTN} !px-2 !py-1 !text-[10px]`}>
                Ver menos
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  )
}

function StatItem({ value, label, onClick }: { value: string; label: string; onClick?: () => void }) {
  const Tag = onClick ? "button" : "div"
  return (
    <Tag
      onClick={onClick}
      className={`flex w-full flex-col items-center bg-white px-1 py-3 text-center ${
        onClick ? "transition-colors hover:bg-[#FF3B00]" : ""
      }`}
    >
      <span className="font-mono text-lg font-black text-black sm:text-xl">{value}</span>
      <span className="mt-1 font-mono text-[8px] font-bold uppercase leading-tight tracking-wider text-black/50 sm:text-[9px]">
        {label}
      </span>
    </Tag>
  )
}
