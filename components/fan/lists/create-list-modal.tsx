"use client"

import { useState } from "react"
import { X } from "lucide-react"
import { createCuratedList, updateCuratedList } from "@/lib/api/curation"
import type { ListVisibility, CuratedListResponse } from "@/lib/api/types/curation"

interface Props {
  list?: CuratedListResponse
  onClose: () => void
  onSaved: () => void
}

export function CreateListModal({ list, onClose, onSaved }: Props) {
  const [title, setTitle] = useState(list?.title ?? "")
  const [description, setDescription] = useState(list?.description ?? "")
  const [visibility, setVisibility] = useState<ListVisibility>(list?.visibility ?? "PRIVATE")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    if (!title.trim() || saving) return
    setSaving(true)
    setError(null)
    try {
      if (list) {
        await updateCuratedList(list.listId, { title, description: description || null, visibility })
      } else {
        await createCuratedList({ title, description: description || null, visibility })
      }
      onSaved()
    } catch {
      setError(`Error al ${list ? "actualizar" : "crear"} la lista. Inténtalo de nuevo.`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-black text-black">{list ? "Editar lista" : "Nueva lista"}</h2>
          <button aria-label="Cerrar" onClick={onClose} className="text-gray-500 hover:text-black">
            <X className="h-5 w-5" />
          </button>
        </div>

        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Título</span>
        <div className="mt-2 rounded-2xl border border-gray-200 bg-white p-3 focus-within:border-black">
          <input
            aria-label="Título"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej: Mejores directos de 2026"
            maxLength={120}
            className="w-full bg-transparent text-sm font-bold text-black placeholder:text-gray-500 focus:outline-none"
          />
        </div>

        <span className="mt-4 block text-[10px] font-bold uppercase tracking-widest text-gray-500">
          Descripción (opcional)
        </span>
        <div className="mt-2 rounded-2xl border border-gray-200 bg-white p-3 focus-within:border-black">
          <textarea
            aria-label="Descripción"
            value={description}
            onChange={(e) => setDescription(e.target.value.slice(0, 500))}
            rows={3}
            className="w-full resize-none bg-transparent text-sm text-black placeholder:text-gray-500 focus:outline-none"
          />
        </div>

        <span className="mt-4 block text-[10px] font-bold uppercase tracking-widest text-gray-500">Visibilidad</span>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(["PRIVATE", "PUBLIC"] as ListVisibility[]).map((v) => (
            <button
              key={v}
              onClick={() => setVisibility(v)}
              className={`rounded-full border px-4 py-2 text-xs font-bold transition-all ${
                visibility === v ? "border-black bg-black text-white" : "border-gray-300 bg-white text-black hover:border-black"
              }`}
            >
              {v === "PRIVATE" ? "Privada" : "Pública"}
            </button>
          ))}
        </div>

        {error && <p className="mt-3 text-xs font-semibold text-red-600">{error}</p>}

        <button
          onClick={handleSubmit}
          disabled={!title.trim() || saving}
          className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-black text-sm font-bold uppercase tracking-widest text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {saving ? "Guardando…" : list ? "Guardar cambios" : "Crear lista"}
        </button>
      </div>
    </div>
  )
}
