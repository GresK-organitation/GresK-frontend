"use client"

import { useCallback, useEffect, useState } from "react"
import Image from "next/image"
import { Medal, Award, Crown, Gem, Lock, CheckCircle2, MapPin, Calendar, Ticket, RotateCcw } from "lucide-react"
import { EmptyBlock, SectionHeading, SkeletonBlock } from "@/components/ui/editorial"
import {
  getMyPassport,
  type PassportResponse,
  type PassportLevel,
  type PassportBadge,
  type PassportBadgeCode,
} from "@/lib/api/passport"

export const LEVEL_META: Record<PassportLevel, { label: string; icon: typeof Medal; className: string }> = {
  BRONZE:   { label: "Bronce",  icon: Medal, className: "border border-black bg-white text-black" },
  SILVER:   { label: "Plata",   icon: Award, className: "border border-black bg-[#F4F1EA] text-black" },
  GOLD:     { label: "Oro",     icon: Crown, className: "border border-black bg-black text-white" },
  PLATINUM: { label: "Platino", icon: Gem,   className: "border-2 border-black bg-black text-white" },
}

const BADGE_META: Record<PassportBadgeCode, { label: string; icon: typeof Medal }> = {
  FIRST_CONCERT:  { label: "Primer concierto", icon: Ticket },
  LOCAL_GUARDIAN: { label: "Guardián local",   icon: MapPin },
  NOMAD:          { label: "Nómada",           icon: Award },
}

function fmtStampDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })
}

export function PassportTab() {
  const [passport, setPassport] = useState<PassportResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const load = useCallback(() => {
    let cancelled = false
    setLoading(true)
    setError(false)
    getMyPassport()
      .then((data) => { if (!cancelled) setPassport(data) })
      .catch(() => { if (!cancelled) setError(true) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => load(), [load])

  if (loading) {
    return <SkeletonBlock className="h-40" />
  }

  if (error || !passport) {
    return (
      <div className="flex flex-col items-center gap-3 border border-black bg-white py-16 text-center">
        <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]">No se ha podido cargar tu pasaporte.</p>
        <button
          onClick={load}
          className="flex items-center gap-1.5 border-2 border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reintentar
        </button>
      </div>
    )
  }

  const levelMeta = LEVEL_META[passport.currentLevel]
  const LevelIcon = levelMeta.icon

  return (
    <div className="space-y-10">
      {/* Nivel actual */}
      <div className="flex items-center gap-4 border border-black bg-white p-5">
        <div className={`flex h-14 w-14 shrink-0 items-center justify-center ${levelMeta.className}`}>
          <LevelIcon className="h-6 w-6" />
        </div>
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">Nivel actual</p>
          <p className="font-sans text-2xl font-black uppercase text-black">{levelMeta.label}</p>
        </div>
      </div>

      {/* Sellos */}
      <div>
        <SectionHeading index="01" title="Sellos" />
        {passport.stamps.length === 0 ? (
          <EmptyBlock title="Sin sellos" description="Aún no tienes sellos." />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {passport.stamps.map((stamp) => (
              <div
                key={stamp.id}
                className="overflow-hidden border border-black bg-white"
              >
                <div className="relative flex h-32 w-full items-center justify-center overflow-hidden border-b border-black bg-[#F4F1EA]">
                  {stamp.posterAssetId ? (
                    <Image src={stamp.posterAssetId} alt={stamp.eventTitle} fill className="object-cover grayscale" />
                  ) : (
                    <Ticket className="h-8 w-8 text-black/30" />
                  )}
                </div>
                <div className="p-4">
                  <p className="truncate font-sans text-sm font-black uppercase text-black">{stamp.eventTitle}</p>
                  <p className="mt-1 flex items-center gap-1 truncate font-mono text-xs text-black/50">
                    <MapPin className="h-3 w-3 shrink-0" /> {stamp.venueName}, {stamp.venueCity}
                  </p>
                  <p className="mt-1 flex items-center gap-1 font-mono text-xs text-black/50">
                    <Calendar className="h-3 w-3 shrink-0" /> {fmtStampDate(stamp.eventDate)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Badges */}
      <div>
        <SectionHeading index="02" title="Insignias" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {passport.badges.map((badge) => (
            <BadgeCard key={badge.code} badge={badge} />
          ))}
        </div>
      </div>
    </div>
  )
}

function BadgeCard({ badge }: { badge: PassportBadge }) {
  const meta = BADGE_META[badge.code]
  const Icon = meta?.icon ?? Award
  return (
    <div
      className={`flex items-center gap-3 border border-black p-4 ${
        badge.achieved ? "bg-white" : "bg-[#F4F1EA] opacity-60"
      }`}
    >
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center ${
        badge.achieved ? "bg-black text-white" : "border border-black bg-white text-black/40"
      }`}>
        {badge.achieved ? <Icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
      </div>
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 font-sans text-sm font-black uppercase text-black">
          {meta?.label ?? badge.code}
          {badge.achieved && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#FF3B00]" />}
        </p>
        <p className="mt-0.5 font-mono text-xs text-black/50">{badge.criteria}</p>
      </div>
    </div>
  )
}
