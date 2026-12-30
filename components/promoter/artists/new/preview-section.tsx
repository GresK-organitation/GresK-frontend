"use client"

import Image from "next/image"
import { EDITORIAL_CARD } from "@/components/ui/editorial"
import { MapPin, Sparkles } from "lucide-react"
import type { ArtistDraft } from "./draft"
import { GENRES } from "./options"
import { SectionCard } from "./section-card"

export function PreviewSection({ draft }: { draft: ArtistDraft }) {
  const genreLabels = draft.genres
    .map((v) => GENRES.find((g) => g.value === v)?.label ?? v)

  return (
    <SectionCard
      title="Vista previa"
      subtitle="Así quedará el artista antes de guardar"
      icon={Sparkles}
      complete
      defaultOpen={false}
    >
      <div className={`overflow-hidden ${EDITORIAL_CARD}`}>
        {draft.imagePreview ? (
          <div className="relative aspect-[16/9] w-full">
            <Image
              src={draft.imagePreview}
              alt={draft.name}
              fill
              sizes="(max-width: 1152px) 100vw, 1152px"
              className="object-cover grayscale"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <h2 className="font-sans text-3xl font-black uppercase leading-tight tracking-tight text-white md:text-4xl">
                {draft.name || "Sin nombre"}
              </h2>
              {draft.origin && (
                <p className="mt-1 flex items-center gap-1 text-sm font-bold text-white/80">
                  <MapPin className="h-3.5 w-3.5" />
                  {draft.origin}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="flex h-40 items-center justify-center bg-[#F4F1EA]">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-black/65">Sin foto</p>
          </div>
        )}

        <div className="space-y-4 p-6">
          {genreLabels.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {genreLabels.map((g) => (
                <span key={g} className="border border-black bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black">
                  {g}
                </span>
              ))}
            </div>
          )}
          {draft.bio && (
            <p className="text-sm leading-relaxed text-black/80">{draft.bio}</p>
          )}
        </div>
      </div>
    </SectionCard>
  )
}
