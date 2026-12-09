"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CalendarDays, ListMusic, MapPin, Mic2, Sparkle } from "lucide-react"
import { getEvent } from "@/lib/api/events"
import { getArtistDiscoveryDetail } from "@/lib/api/discovery"
import { getVenue } from "@/lib/api/venues"
import { getCuratedList } from "@/lib/api/curated-lists"
import {
  getTastemaker,
  RECOMMENDATION_TARGET_LABELS,
  type RecommendationResponse,
  type RecommendationTargetType,
  type TastemakerResponse,
} from "@/lib/api/tastemakers"
import { TastemakerTypeBadge, SponsoredBadge, ConflictOfInterestNotice, RecommendationStatusBadge } from "./badges"

export interface TargetPreview {
  title: string
  subtitle?: string
  href: string | null
  /** Referencia cruda de la foto del destino (portada del evento / foto del artista), si existe. */
  imageUrl?: string | null
}

const TARGET_ICONS: Record<RecommendationTargetType, typeof CalendarDays> = {
  EVENT: CalendarDays,
  ARTIST: Mic2,
  VENUE: MapPin,
  CURATED_LIST: ListMusic,
}

/** Exportada para reutilizar la resolución de objetivo fuera de esta tarjeta (p.ej. `components/inicio/`). */
export async function resolveTarget(rec: RecommendationResponse): Promise<TargetPreview> {
  try {
    switch (rec.targetType) {
      case "EVENT": {
        const event = await getEvent(rec.targetId)
        return {
          title: event.title,
          subtitle: event.place ?? event.city ?? undefined,
          href: `/events/${rec.targetId}?rec=${rec.id}`,
          imageUrl: event.coverImageUrl,
        }
      }
      case "ARTIST": {
        const artist = await getArtistDiscoveryDetail(rec.targetId)
        return {
          title: artist.name,
          subtitle: artist.origin,
          href: `/descubre/${rec.targetId}`,
          imageUrl: artist.imageAssetId,
        }
      }
      case "VENUE": {
        const venue = await getVenue(rec.targetId)
        return { title: venue.name, subtitle: venue.address?.city, href: null }
      }
      case "CURATED_LIST": {
        const list = await getCuratedList(rec.targetId)
        return { title: list.title, href: `/lists/${rec.targetId}` }
      }
    }
  } catch {
    return { title: "Contenido no disponible", href: null }
  }
}

interface Props {
  recommendation: RecommendationResponse
  /** Si ya se conoce (p.ej. en el perfil del propio creador), evita volver a pedirlo. */
  tastemaker?: TastemakerResponse
  /** Oculta la cabecera con el nombre del creador (útil dentro de su propio perfil). */
  showTastemaker?: boolean
  /** Muestra el estado (borrador/publicada/retirada) — vistas de gestión. */
  showStatus?: boolean
}

export function RecommendationCard({ recommendation, tastemaker, showTastemaker = true, showStatus = false }: Props) {
  const [target, setTarget] = useState<TargetPreview | null>(null)
  const [author, setAuthor] = useState<TastemakerResponse | null>(tastemaker ?? null)

  useEffect(() => {
    let cancelled = false
    resolveTarget(recommendation).then((t) => { if (!cancelled) setTarget(t) })
    return () => { cancelled = true }
  }, [recommendation])

  useEffect(() => {
    if (tastemaker) { setAuthor(tastemaker); return }
    if (!showTastemaker) return
    let cancelled = false
    getTastemaker(recommendation.tastemakerId)
      .then((t) => { if (!cancelled) setAuthor(t) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [recommendation.tastemakerId, tastemaker, showTastemaker])

  const Icon = TARGET_ICONS[recommendation.targetType]
  const targetLabel = RECOMMENDATION_TARGET_LABELS[recommendation.targetType]

  // El objetivo y el creador pueden llevar a rutas distintas — dos <Link>
  // independientes dentro de la tarjeta en vez de anidar un <a> en otro.
  const targetHeader = (
    <div className="flex items-center gap-2">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gray-50">
        <Icon className="h-4 w-4 text-black" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{targetLabel}</p>
        <p className="truncate text-base font-black text-black">{target?.title ?? "Cargando…"}</p>
        {target?.subtitle && <p className="truncate text-xs text-gray-500">{target.subtitle}</p>}
      </div>
    </div>
  )

  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-gray-200 bg-white p-5 transition-all hover:border-black hover:shadow-lg">
      <div className="flex items-start justify-between gap-2">
        {target?.href ? (
          <Link href={target.href} className="min-w-0">
            {targetHeader}
          </Link>
        ) : (
          targetHeader
        )}
        {showStatus && <RecommendationStatusBadge status={recommendation.status} />}
      </div>

      {recommendation.note && (
        <p className="line-clamp-3 text-sm font-medium text-gray-600">&ldquo;{recommendation.note}&rdquo;</p>
      )}

      {recommendation.sponsored && <SponsoredBadge />}
      {recommendation.conflictOfInterest && <ConflictOfInterestNotice />}

      {showTastemaker && author && (
        <Link
          href={`/tastemakers/${author.id}`}
          className="mt-1 flex items-center gap-2 border-t border-gray-100 pt-3 text-xs font-bold text-gray-600 hover:text-black"
        >
          <Sparkle className="h-3 w-3" />
          {author.displayName}
          <TastemakerTypeBadge type={author.type} />
        </Link>
      )}
    </div>
  )
}
