"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { resolveTarget, type TargetPreview } from "@/components/fan/tastemakers/recommendation-card"
import { spotifyArtistEmbed } from "@/components/fan/discovery/artist-story-card"
import { getArtistDiscoveryDetail } from "@/lib/api/discovery"
import { getTastemaker, TASTEMAKER_TYPE_LABELS } from "@/lib/api/tastemaker"
import type { RecommendationResponse, TastemakerResponse } from "@/lib/api/types/tastemaker"
import { usePlayer } from "@/lib/player-context"

interface Target extends TargetPreview {
  embed: string | null
}

const BUTTON = "flex min-h-11 shrink-0 items-center bg-black px-3.5 font-sans text-[13px] font-bold text-white!"
const SEE_LABEL = { ARTIST: "Ver artista", EVENT: "Ver evento", CURATED_LIST: "Ver lista", VENUE: null }

async function loadTarget(rec: RecommendationResponse): Promise<Target> {
  if (rec.targetType !== "ARTIST") return { ...(await resolveTarget(rec)), embed: null }
  try {
    const artist = await getArtistDiscoveryDetail(rec.targetId)
    return {
      title: artist.name, subtitle: artist.origin, href: `/descubre/${rec.targetId}`,
      embed: spotifyArtistEmbed(artist.spotifyUrl),
    }
  } catch {
    return { title: "Contenido no disponible", href: null, embed: null }
  }
}

/** Recomendación de un creador, en formato cartel. El botón depende de lo recomendado. */
export function CreatorCard({ recommendation }: { recommendation: RecommendationResponse }) {
  const [target, setTarget] = useState<Target | null>(null)
  const [author, setAuthor] = useState<TastemakerResponse | null>(null)
  const player = usePlayer()

  useEffect(() => {
    let cancelled = false
    loadTarget(recommendation).then((t) => !cancelled && setTarget(t))
    getTastemaker(recommendation.tastemakerId)
      .then((a) => !cancelled && setAuthor(a))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [recommendation])

  const playing = player.current?.artistId === recommendation.targetId
  const see = SEE_LABEL[recommendation.targetType]

  return (
    <section aria-label="Recomendación de un creador" className="flex flex-col gap-3 border border-black bg-[#FF3B00] px-4 py-5 text-black">
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest">
        Un creador recomienda{recommendation.sponsored && " · Patrocinado"}
      </p>
      <h2 className="break-words font-sans text-4xl! font-black uppercase leading-[0.92] tracking-tighter text-black">
        {target?.href ? <Link href={target.href} className="text-black!">{target.title}</Link> : target?.title ?? "…"}
      </h2>
      {target?.subtitle && <p className="font-mono text-xs uppercase">{target.subtitle}</p>}
      {recommendation.note && <p className="font-sans text-[15px] font-medium leading-relaxed">“{recommendation.note}”</p>}
      <div className="flex items-center justify-between gap-3 border-t-2 border-black pt-3">
        <p className="min-w-0 font-mono text-xs font-bold uppercase">
          {author && (
            <Link href={`/tastemakers/${author.id}`} className="text-black!">
              {author.displayName} · {TASTEMAKER_TYPE_LABELS[author.type]}
            </Link>
          )}
        </p>
        {target?.embed ? (
          <button
            type="button"
            aria-pressed={playing}
            onClick={() => player.toggle({ artistId: recommendation.targetId, name: target.title, embed: target.embed! })}
            className={BUTTON}
          >
            {playing ? "Parar" : "Escuchar"}
          </button>
        ) : (
          see && target?.href && <Link href={target.href} className={BUTTON}>{see}</Link>
        )}
      </div>
    </section>
  )
}
