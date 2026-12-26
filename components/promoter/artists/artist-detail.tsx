"use client"

import Link from "next/link"
import { useState } from "react"
import { Star, Link2, ExternalLink, Mail } from "lucide-react"
import { ArtistExplorePanel } from "@/components/promoter/artist-explore-panel"
import { ArtistEpkPanel } from "@/components/promoter/artist-epk-panel"
import { ArtistRosterPanel } from "@/components/promoter/artist-roster-panel"
import { ArtistBandMembersPanel } from "@/components/promoter/artist-band-members-panel"
import { ArtistTourHistoryPanel } from "@/components/promoter/artist-tour-history-panel"
import { ArtistTractionPanel } from "@/components/promoter/artist-traction-panel"
import { EDITORIAL_BTN } from "@/components/ui/editorial"
import type { PromoterArtist } from "@/lib/api/types/artist"
import { Pill } from "./artist-bits"

type DetailTab = "resumen" | "epk" | "roster" | "banda" | "historico" | "traccion" | "explora"

const DETAIL_TABS: { id: DetailTab; label: string }[] = [
  { id: "resumen", label: "Resumen" },
  { id: "epk", label: "EPK" },
  { id: "roster", label: "Equipo" },
  { id: "banda", label: "Banda" },
  { id: "historico", label: "Histórico" },
  { id: "traccion", label: "Tracción" },
  { id: "explora", label: "Explora" },
]

export function ArtistDetail({ artist }: { artist: PromoterArtist }) {
  const [tab, setTab] = useState<DetailTab>("resumen")

  return (
    <div className="space-y-5 border-t border-black bg-[#F4F1EA] p-5">
      <div className="flex flex-wrap gap-2">
        {DETAIL_TABS.map((t) => (
          <Pill key={t.id} active={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
          </Pill>
        ))}
      </div>

      {tab === "resumen" && <Summary artist={artist} />}

      {tab === "epk" && <ArtistEpkPanel artistId={artist.id} />}
      {tab === "roster" && <ArtistRosterPanel artistId={artist.id} />}
      {tab === "banda" && <ArtistBandMembersPanel artistId={artist.id} />}
      {tab === "historico" && <ArtistTourHistoryPanel artistId={artist.id} />}
      {tab === "traccion" && <ArtistTractionPanel artistId={artist.id} />}
      {tab === "explora" && <ArtistExplorePanel artistId={artist.id} />}
    </div>
  )
}

function Summary({ artist }: { artist: PromoterArtist }) {
  return (
    <>
      {/* Bio */}
      <div>
        <Link href={`/promoter/artists/${artist.id}/edit`} className={`${EDITORIAL_BTN} float-right ml-4 px-3 py-2`}>
          Editar ficha
        </Link>
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
          Biografía
        </p>
        <p className="mt-2 text-sm leading-relaxed text-black">
          {artist.bio || "Sin biografía."}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Contacto */}
        <div className="border border-black bg-white p-4">
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
            Contacto / Representante
          </p>
          <a
            href={`mailto:${artist.contact}`}
            className="mt-1.5 flex items-center gap-2 font-mono text-sm font-bold text-black transition-colors hover:text-[#c42e00]"
          >
            <Mail className="h-3.5 w-3.5" />
            {artist.contact}
          </a>
        </div>

        {/* Redes */}
        <div className="border border-black bg-white p-4">
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
            Redes sociales
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            {artist.socialSpotify && (
              <a
                href={artist.socialSpotify}
                className="flex items-center gap-1.5 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
              >
                <ExternalLink className="h-3 w-3" />
                Spotify
              </a>
            )}
            {artist.socialInstagram && (
              <a
                href={artist.socialInstagram}
                className="flex items-center gap-1.5 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
              >
                <Link2 className="h-3 w-3" />
                Instagram
              </a>
            )}
            {!artist.socialSpotify && !artist.socialInstagram && (
              <p className="font-mono text-xs uppercase tracking-widest text-black/65">Sin redes añadidas</p>
            )}
          </div>
        </div>
      </div>

      {/* Historial de eventos */}
      <div className="border border-black bg-white p-4">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
          Contrataciones contigo
        </p>
        <div className="mt-3 flex items-center gap-6">
          <div>
            <p className="font-sans text-2xl font-black text-black">
              {artist.eventsPlayed}
            </p>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
              Eventos
            </p>
          </div>
          <div>
            <div className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-black text-black" />
              <p className="font-sans text-2xl font-black text-black">
                {artist.avgRating.toFixed(1)}
              </p>
            </div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
              Nota media
            </p>
          </div>
          <div>
            <p className="font-sans text-2xl font-black text-black">{artist.fee || "—"}</p>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
              Caché
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
