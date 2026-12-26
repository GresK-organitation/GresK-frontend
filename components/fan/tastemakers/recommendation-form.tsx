"use client"

import { useState, type FormEvent } from "react"
import { Plus } from "lucide-react"
import { createRecommendation, RECOMMENDATION_TARGET_LABELS } from "@/lib/api/tastemaker"
import type { RecommendationTargetType } from "@/lib/api/types/tastemaker"

const TARGET_TYPES: RecommendationTargetType[] = ["EVENT", "ARTIST", "VENUE", "CURATED_LIST"]

const TARGET_ID_HINTS: Record<RecommendationTargetType, string> = {
  EVENT: "UUID del evento (lo encuentras en la URL de su página de detalle)",
  ARTIST: "UUID del artista (lo encuentras en la URL de su ficha en Descubre)",
  VENUE: "UUID del recinto",
  CURATED_LIST: "UUID de la lista curada (lo encuentras en la URL de la lista)",
}

/** Alta de una recomendación: se crea como borrador y se publica aparte. */
export function RecommendationForm({ onCreated }: { onCreated: () => void }) {
  const [targetType, setTargetType] = useState<RecommendationTargetType>("EVENT")
  const [targetId, setTargetId] = useState("")
  const [note, setNote] = useState("")
  const [sponsored, setSponsored] = useState(false)
  const [sponsorName, setSponsorName] = useState("")
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!targetId.trim()) return
    if (sponsored && !sponsorName.trim()) {
      setCreateError("Indica el nombre del patrocinador — es obligatorio si activas «patrocinado».")
      return
    }
    setCreating(true)
    setCreateError(null)
    try {
      await createRecommendation({
        targetType,
        targetId: targetId.trim(),
        note: note.trim() || undefined,
        sponsored,
        sponsorName: sponsored ? sponsorName.trim() : undefined,
      })
      setTargetId("")
      setNote("")
      setSponsored(false)
      setSponsorName("")
      onCreated()
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Error al crear la recomendación")
    } finally {
      setCreating(false)
    }
  }

  return (
    <form onSubmit={handleCreate} className="mb-8 space-y-4 rounded-2xl border border-gray-200 p-6">
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gray-500">
        <Plus className="h-3.5 w-3.5" /> Nueva recomendación
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
            Tipo de contenido
          </span>
          <select
            value={targetType}
            onChange={(e) => setTargetType(e.target.value as RecommendationTargetType)}
            className="w-full rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
          >
            {TARGET_TYPES.map((t) => (
              <option key={t} value={t}>{RECOMMENDATION_TARGET_LABELS[t]}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
            ID del contenido
          </span>
          <input
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            placeholder="UUID"
            required
            className="w-full rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-black focus:outline-none focus:border-black"
          />
        </label>
      </div>
      <p className="-mt-2 text-[11px] text-gray-500">{TARGET_ID_HINTS[targetType]}</p>

      <label className="block">
        <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
          Nota (opcional)
        </span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          className="w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-black focus:outline-none focus:border-black"
        />
      </label>

      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-xs font-bold text-black">
          <input
            type="checkbox"
            checked={sponsored}
            onChange={(e) => setSponsored(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300"
          />
          Contenido patrocinado
        </label>
      </div>
      {sponsored && (
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
            Nombre del patrocinador
          </span>
          <input
            value={sponsorName}
            onChange={(e) => setSponsorName(e.target.value)}
            required={sponsored}
            className="w-full rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-black focus:outline-none focus:border-black"
          />
        </label>
      )}

      {createError && <p className="text-xs font-bold text-red-600">{createError}</p>}

      <button
        type="submit"
        disabled={creating || !targetId.trim()}
        className="rounded-full bg-black px-6 py-2.5 text-sm font-bold uppercase tracking-widest text-white transition-all hover:bg-gray-800 disabled:opacity-50"
      >
        {creating ? "Creando…" : "Crear borrador"}
      </button>
    </form>
  )
}
