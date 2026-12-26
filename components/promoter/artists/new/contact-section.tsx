"use client"

import Image from "next/image"
import { EDITORIAL_CARD } from "@/components/ui/editorial"
import { Music2, Mail, Link2 } from "lucide-react"
import type { ArtistDraft, UpdateDraft } from "./draft"
import { Label, SectionCard } from "./section-card"

export function ContactSection({
  draft, update, complete,
}: {
  draft: ArtistDraft
  update: UpdateDraft
  complete: boolean
}) {
  return (
    <SectionCard
      title="Contacto y redes"
      subtitle="Email de contacto o manager y enlace a Instagram"
      icon={Mail}
      complete={complete}
    >
      {/* Email */}
      <label className="block">
        <Label>Email de contacto / Representante *</Label>
        <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-black/60" />
            <input
              type="email"
              value={draft.contact}
              onChange={(e) => update("contact", e.target.value)}
              placeholder="manager@artista.com"
              className="flex-1 bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/55"
            />
          </div>
        </div>
      </label>

      {/* Instagram */}
      <label className="block mt-8">
        <Label>Instagram (opcional)</Label>
        <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-black/60" />
            <input
              type="url"
              value={draft.socialInstagram}
              onChange={(e) => update("socialInstagram", e.target.value)}
              placeholder="https://instagram.com/artista"
              className="flex-1 bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/55"
            />
          </div>
        </div>
      </label>

      {/* Resumen Spotify si ya está vinculado desde Identidad */}
      {draft.spotifyArtistId && (
        <div className={`mt-8 flex items-center gap-3 p-4 ${EDITORIAL_CARD}`}>
          {draft.spotifyImageUrl ? (
            <Image
              src={draft.spotifyImageUrl}
              alt={draft.spotifyName}
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 object-cover grayscale"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-black bg-[#F4F1EA]">
              <Music2 className="h-4 w-4 text-black/60" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              Spotify vinculado
            </p>
            <p className="truncate font-sans text-sm font-black uppercase tracking-tight text-black">{draft.spotifyName}</p>
          </div>
          <span className="bg-black px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-widest text-white">
            ✓
          </span>
        </div>
      )}

      {/* Info de privacidad */}
      <div className={`mt-8 p-5 ${EDITORIAL_CARD}`}>
        <p className="font-mono text-[11px] leading-relaxed text-black/60">
          <span className="font-bold text-black">Solo tú verás esta información.</span>{" "}
          Los datos de contacto y el caché son privados y no se muestran al público en GresK.
        </p>
      </div>
    </SectionCard>
  )
}
