"use client"

import Image from "next/image"
import { Music2, Star, Trash2, Mail, ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react"
import { EDITORIAL_CARD } from "@/components/ui/editorial"
import type { ArtistStatus, PromoterArtist } from "@/lib/api/types/artist"
import { shortDate } from "@/lib/promoter/artist-filters"
import { CopyEmailButton, Dash, IconLink, NextGig, PendingBadges, StatusSelect } from "./artist-bits"
import { ArtistDetail } from "./artist-detail"
import type { SortDir, SortKey } from "./list-model"

const COLUMNS: { key: SortKey; label: string; className?: string }[] = [
  { key: "name", label: "Artista" },
  { key: "status", label: "Estado" },
  { key: "next", label: "Próximo bolo" },
  { key: "fee", label: "Caché" },
  { key: "followers", label: "Seguidores" },
  { key: "events", label: "Eventos" },
  { key: "rating", label: "Nota" },
]

export function ArtistTable({
  artists,
  sortKey,
  sortDir,
  onSort,
  expandedId,
  onToggle,
  onDelete,
  onStatusChange,
  selected,
  allSelected,
  onSelect,
  onSelectAll,
}: {
  artists: PromoterArtist[]
  sortKey: SortKey
  sortDir: SortDir
  onSort: (key: SortKey) => void
  expandedId: string | null
  onToggle: (id: string) => void
  onDelete: (artist: PromoterArtist) => void
  onStatusChange: (artist: PromoterArtist, status: ArtistStatus) => void
  selected: Set<string>
  allSelected: boolean
  onSelect: (id: string) => void
  onSelectAll: () => void
}) {
  return (
    <div className={`overflow-x-auto ${EDITORIAL_CARD}`}>
      <table className="w-full min-w-[980px] border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-black bg-[#F4F1EA]">
            <th scope="col" className="w-10 px-3 py-2">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={onSelectAll}
                aria-label="Seleccionar todos los artistas visibles"
                className="h-4 w-4 cursor-pointer accent-black"
              />
            </th>
            {COLUMNS.map((col) => {
              const active = sortKey === col.key
              const Icon = active ? (sortDir === "asc" ? ChevronUp : ChevronDown) : ChevronsUpDown
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={active ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
                  className="px-3 py-2"
                >
                  <button
                    onClick={() => onSort(col.key)}
                    className={`flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest transition-colors hover:text-[#c42e00] ${
                      active ? "text-black" : "text-black/65"
                    }`}
                  >
                    {col.label}
                    <Icon className="h-3 w-3" />
                  </button>
                </th>
              )
            })}
            <th scope="col" className="px-3 py-2 text-right font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody>
          {artists.map((artist) => (
            <ArtistRow
              key={artist.id}
              artist={artist}
              expanded={expandedId === artist.id}
              onToggle={() => onToggle(artist.id)}
              onDelete={() => onDelete(artist)}
              onStatusChange={(status) => onStatusChange(artist, status)}
              selected={selected.has(artist.id)}
              onSelect={() => onSelect(artist.id)}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ArtistRow({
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
    <>
      <tr
        className={`border-b border-black/20 align-middle ${
          selected ? "bg-[#FF3B00]/10" : expanded ? "bg-[#F4F1EA]" : "hover:bg-[#F4F1EA]/60"
        }`}
      >
        <td className="w-10 px-3 py-3">
          <input
            type="checkbox"
            checked={selected}
            onChange={onSelect}
            aria-label={`Seleccionar a ${artist.name}`}
            className="h-4 w-4 cursor-pointer accent-black"
          />
        </td>
        <td className="px-3 py-3">
          <button
            onClick={onToggle}
            aria-expanded={expanded}
            className="relative flex w-full items-center gap-3 text-left"
          >
            <span className="sr-only">{expanded ? "Ocultar" : "Ver"} ficha de </span>
            <span className="relative h-11 w-11 shrink-0 overflow-hidden border border-black bg-[#F4F1EA]">
              {artist.imageUrl ? (
                <Image src={artist.imageUrl} alt="" fill sizes="44px" className="object-cover grayscale" />
              ) : (
                <span className="flex h-full w-full items-center justify-center">
                  <Music2 className="h-4 w-4 text-black/55" />
                </span>
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-sans text-sm font-black uppercase leading-tight tracking-tight text-black">
                {artist.name}
              </span>
              <span className="mt-0.5 block truncate font-mono text-[11px] uppercase tracking-widest text-black/60">
                {artist.origin}
                {artist.genres.length > 0 && ` · ${artist.genres.slice(0, 2).join(" / ")}`}
              </span>
            </span>
            <ChevronDown
              className={`ml-auto h-3.5 w-3.5 shrink-0 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
            />
          </button>
        </td>
        <td className="px-3 py-3">
          <StatusSelect artist={artist} onChange={onStatusChange} />
          <PendingBadges artist={artist} className="mt-1.5" />
        </td>
        <td className="px-3 py-3">
          <NextGig artist={artist} />
        </td>
        <td className="whitespace-nowrap px-3 py-3 font-mono text-xs font-bold text-black">
          {artist.fee || <Dash />}
        </td>
        <td className="whitespace-nowrap px-3 py-3 font-mono text-xs font-bold text-black">
          {artist.followers || <Dash />}
        </td>
        <td className="px-3 py-3 font-mono text-xs font-bold text-black">
          {artist.eventsPlayed}
          {artist.lastEventDate && (
            <span className="mt-0.5 block whitespace-nowrap text-[11px] font-normal uppercase tracking-widest text-black/65">
              último {shortDate(artist.lastEventDate)}
            </span>
          )}
        </td>
        <td className="px-3 py-3">
          {artist.eventsPlayed > 0 ? (
            <span className="flex items-center gap-1 font-mono text-xs font-bold text-black">
              <Star className="h-3.5 w-3.5 fill-black text-black" />
              {artist.avgRating.toFixed(1)}
            </span>
          ) : (
            <Dash />
          )}
        </td>
        <td className="px-3 py-3">
          <div className="flex items-center justify-end gap-1.5">
            <CopyEmailButton email={artist.contact} name={artist.name} />
            <IconLink href={`mailto:${artist.contact}`} label={`Escribir a ${artist.name}`}>
              <Mail className="h-3.5 w-3.5" />
            </IconLink>
            <button
              onClick={onDelete}
              aria-label={`Eliminar ${artist.name}`}
              title="Eliminar"
              className="flex h-8 w-8 items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-black">
          <td colSpan={COLUMNS.length + 2} className="p-0">
            <ArtistDetail artist={artist} />
          </td>
        </tr>
      )}
    </>
  )
}
