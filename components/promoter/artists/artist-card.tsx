"use client"

import Image from "next/image"
import { Music2, Star, MapPin, Trash2, Users, Link2, ExternalLink, Mail, Calendar, Tag, ChevronDown, Euro } from "lucide-react"
import { EDITORIAL_CARD } from "@/components/ui/editorial"
import type { ArtistStatus, PromoterArtist } from "@/lib/api/types/artist"
import { CopyEmailButton, IconLink, NextGig, PendingBadges, StatusSelect } from "./artist-bits"
import { ArtistDetail } from "./artist-detail"

export function ArtistCard({
  artist,
  expanded,
  onToggle,
  onDelete,
  onStatusChange,
  selected,
  onSelect,
}: {
  artist: PromoterArtist
  expanded: boolean
  onToggle: () => void
  onDelete: () => void
  onStatusChange: (status: ArtistStatus) => void
  selected: boolean
  onSelect: () => void
}) {
  return (
    <article className={`group overflow-hidden ${EDITORIAL_CARD} ${selected ? "outline outline-2 outline-[#FF3B00]" : ""}`}>
      {/* Cabecera siempre visible */}
      <div className="flex flex-col gap-4 p-5 sm:flex-row">
        {/* Foto */}
        <div className="relative h-24 w-24 shrink-0 overflow-hidden border border-black bg-[#F4F1EA]">
          {artist.imageUrl ? (
            <Image
              src={artist.imageUrl}
              alt={artist.name}
              fill
              sizes="96px"
              className="object-cover grayscale"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Music2 className="h-8 w-8 text-black/55" />
            </div>
          )}
        </div>

        {/* Info principal */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={onSelect}
                  aria-label={`Seleccionar a ${artist.name}`}
                  className="h-4 w-4 cursor-pointer accent-black"
                />
                <StatusSelect artist={artist} onChange={onStatusChange} />
                {artist.spotifyLinked && (
                  <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/70">
                    Spotify ✓
                  </span>
                )}
                <PendingBadges artist={artist} />
              </div>
              {artist.nextGig && (
                <div className="mt-2">
                  <NextGig artist={artist} />
                </div>
              )}
              <h3 className="mt-1.5 font-sans text-xl font-black uppercase leading-tight tracking-tight text-black">
                {artist.name}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-widest text-black/60">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {artist.origin}
                </span>
                <span className="flex items-center gap-1">
                  <Tag className="h-3 w-3" />
                  {artist.genres.join(" · ")}
                </span>
              </div>
            </div>

            {/* Rating */}
            <div className="shrink-0 text-right">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                Nota
              </p>
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-black text-black" />
                <span className="font-sans text-lg font-black text-black">
                  {artist.avgRating.toFixed(1)}
                </span>
              </div>
            </div>
          </div>

          {/* Stats inline */}
          <div className="grid grid-cols-3 gap-2">
            <InlineStat
              icon={Calendar}
              label="Eventos"
              value={artist.eventsPlayed.toString()}
            />
            <InlineStat
              icon={Users}
              label="Seguidores"
              value={artist.followers}
            />
            <InlineStat icon={Euro} label="Caché" value={artist.fee} />
          </div>

          {/* Géneros chips */}
          <div className="flex flex-wrap gap-1.5">
            {artist.genres.map((g) => (
              <span
                key={g}
                className="border border-black bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black"
              >
                {g}
              </span>
            ))}
            {artist.tags.map((t) => (
              <span
                key={t}
                className="border border-black/20 bg-white px-2 py-1 font-mono text-[11px] uppercase tracking-widest text-black/60"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Panel expandible con transición */}
      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${
          expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <ArtistDetail artist={artist} />
        </div>
      </div>

      {/* Footer acciones */}
      <div className="flex items-center justify-between gap-2 border-t border-black px-5 py-3">
        <button
          onClick={onToggle}
          aria-expanded={expanded}
          className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#c42e00]"
        >
          {expanded ? "Ver menos" : "Ver ficha completa"}
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-300 ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </button>

        <div className="flex items-center gap-2">
          {/* Contacto rápido */}
          <CopyEmailButton email={artist.contact} name={artist.name} />
          <IconLink href={`mailto:${artist.contact}`} label={`Escribir a ${artist.name}`}>
            <Mail className="h-3.5 w-3.5" />
          </IconLink>
          {artist.socialInstagram && (
            <IconLink href={artist.socialInstagram} label="Instagram">
              <Link2 className="h-3.5 w-3.5" />
            </IconLink>
          )}
          {artist.socialSpotify && (
            <IconLink href={artist.socialSpotify} label="Spotify">
              <ExternalLink className="h-3.5 w-3.5" />
            </IconLink>
          )}

          <span className="h-4 w-px bg-black/30" />

          <button
            onClick={onDelete}
            aria-label={`Eliminar ${artist.name}`}
            title="Eliminar"
            className="flex h-8 w-8 items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  )
}

function InlineStat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value: string
}) {
  return (
    <div className="border border-black bg-white px-3 py-2">
      <div className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-widest text-black/65">
        <Icon className="h-2.5 w-2.5" />
        {label}
      </div>
      <p className="mt-0.5 truncate font-mono text-xs font-black text-black">{value || "—"}</p>
    </div>
  )
}
