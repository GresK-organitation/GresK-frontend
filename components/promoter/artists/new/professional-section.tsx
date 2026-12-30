"use client"

import { useState } from "react"
import { Plus, Check, Users, Euro, X, Tag, Star } from "lucide-react"
import type { ArtistDraft, UpdateDraft } from "./draft"
import { STATUS_OPTIONS, TAG_SUGGESTIONS } from "./options"
import { Label, SectionCard } from "./section-card"

export function ProfessionalSection({
  draft, update, complete,
}: {
  draft: ArtistDraft
  update: UpdateDraft
  complete: boolean
}) {
  const [tagInput, setTagInput] = useState("")

  const addTag = () => {
    const t = tagInput.trim()
    if (!t || draft.tags.includes(t)) return
    update("tags", [...draft.tags, t])
    setTagInput("")
  }

  return (
    <SectionCard
      title="Perfil profesional"
      subtitle="Biografía, estado, caché y etiquetas para tu equipo"
      icon={Star}
      complete={complete}
    >
      {/* Biografía */}
      <label className="block">
        <Label>Biografía</Label>
        <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
          <textarea
            value={draft.bio}
            onChange={(e) => update("bio", e.target.value.slice(0, 600))}
            placeholder="Cuarteto barcelonés que mezcla… su tercer LP llega este otoño…"
            rows={5}
            className="w-full resize-none bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/55"
          />
          <p className="mt-1 text-right font-mono text-[11px] text-black/65">
            {draft.bio.length}/600
          </p>
        </div>
      </label>

      {/* Status */}
      <div className="mt-8">
        <Label>Estado</Label>
        <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s.value}
              onClick={() => update("status", s.value)}
              className={`flex items-center justify-between border p-4 text-left transition-colors ${
                draft.status === s.value
                  ? "border-black bg-black text-white"
                  : "border-black bg-white text-black hover:bg-[#F4F1EA]"
              }`}
            >
              <div>
                <p className="font-sans text-sm font-black uppercase tracking-tight">{s.label}</p>
                <p className={`font-mono text-[11px] ${draft.status === s.value ? "text-white/70" : "text-black/60"}`}>
                  {s.hint}
                </p>
              </div>
              {draft.status === s.value && <Check className="h-5 w-5 shrink-0" />}
            </button>
          ))}
        </div>
      </div>

      {/* Caché + Seguidores */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <Label>Caché aproximado</Label>
          <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
            <div className="flex items-center gap-2">
              <Euro className="h-4 w-4 text-black/60" />
              <input
                type="text"
                value={draft.fee}
                onChange={(e) => update("fee", e.target.value)}
                placeholder="500–1.500€"
                className="flex-1 bg-transparent font-mono font-mono text-sm font-bold text-black outline-none placeholder:text-black/55"
              />
            </div>
          </div>
        </label>
        <label className="block">
          <Label>Seguidores (aprox.)</Label>
          <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-black/60" />
              <input
                type="text"
                value={draft.followers}
                onChange={(e) => update("followers", e.target.value)}
                placeholder="12.4K"
                className="flex-1 bg-transparent font-mono font-mono text-sm font-bold text-black outline-none placeholder:text-black/55"
              />
            </div>
          </div>
        </label>
      </div>

      {/* Tags */}
      <div className="mt-8">
        <Label>Etiquetas internas</Label>
        <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-black/60" />
            <input
              aria-label="Etiqueta nueva"
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag() } }}
              placeholder="Ej: rider sencillo, versátil…"
              className="flex-1 bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/55"
            />
            <button aria-label="Añadir etiqueta" onClick={addTag} disabled={!tagInput.trim()}
              className="flex h-8 w-8 items-center justify-center border border-black bg-black text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:border-black/20 disabled:bg-black/10 disabled:text-black/30"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          {draft.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {draft.tags.map((t) => (
                <span key={t} className="flex items-center gap-1.5 border border-black bg-black px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-white">
                  {t}
                  <button aria-label={`Quitar la etiqueta ${t}`} onClick={() => update("tags", draft.tags.filter((x) => x !== t))}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
        {/* Sugerencias */}
        <div className="mt-3 flex flex-wrap gap-2">
          {TAG_SUGGESTIONS.filter((t) => !draft.tags.includes(t)).map((t) => (
            <button key={t} onClick={() => update("tags", [...draft.tags, t])}
              className="border border-dashed border-black/50 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:border-black hover:text-black"
            >
              + {t}
            </button>
          ))}
        </div>
      </div>
    </SectionCard>
  )
}
