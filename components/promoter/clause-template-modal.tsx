"use client"

import { useState } from "react"
import { X, BookText } from "lucide-react"
import { createClauseTemplate, updateClauseTemplate } from "@/lib/api/contract"
import type { ClauseCategory, ClauseTemplate, ContractType } from "@/lib/api/types/contract"
import { TokenTextarea } from "@/components/promoter/contract/token-textarea"

interface Props {
  template?: ClauseTemplate | null
  onClose: () => void
  onSaved: () => void
}

const CATEGORY_LABEL: Record<ClauseCategory, string> = {
  FORCE_MAJEURE: "Fuerza mayor",
  CANCELLATION: "Cancelación",
  EXCLUSIVITY_TERRITORIAL: "Exclusividad territorial",
  RIDER_ANNEX: "Anexo de rider",
  PAYMENT: "Pago",
  CONFIDENTIALITY: "Confidencialidad",
  CUSTOM: "Personalizada",
}

const TYPE_LABEL: Record<ContractType, string> = {
  PERFORMANCE: "Actuación",
  REPRESENTATION: "Representación",
  TICKETING: "Venta de entradas",
  PRIVATE_FESTIVAL: "Festival privado",
}

const ALL_TYPES = Object.keys(TYPE_LABEL) as ContractType[]

export function ClauseTemplateModal({ template, onClose, onSaved }: Props) {
  const [category, setCategory] = useState<ClauseCategory>(template?.category ?? "CUSTOM")
  const [title, setTitle] = useState(template?.title ?? "")
  const [contentTemplate, setContentTemplate] = useState(template?.contentTemplate ?? "")
  const [applicableTypes, setApplicableTypes] = useState<ContractType[]>(template?.applicableTypes ?? [])
  const [jurisdictionScope, setJurisdictionScope] = useState(template?.jurisdictionScope === "ANY" ? "" : (template?.jurisdictionScope ?? ""))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function toggleType(t: ContractType) {
    setApplicableTypes((prev) => prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t])
  }

  function validate(): string | null {
    if (!title.trim()) return "El título es obligatorio"
    if (!contentTemplate.trim()) return "El contenido es obligatorio"
    if (applicableTypes.length === 0) return "Selecciona al menos un tipo de contrato"
    return null
  }

  async function handleSave() {
    const err = validate()
    if (err) { setError(err); return }
    setSaving(true)
    setError(null)
    try {
      const payload = {
        category,
        title: title.trim(),
        contentTemplate: contentTemplate.trim(),
        applicableTypes,
        jurisdictionScope: jurisdictionScope.trim() || null,
      }
      if (template) {
        await updateClauseTemplate(template.id, payload)
      } else {
        await createClauseTemplate(payload)
      }
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al guardar")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-lg border-2 border-black bg-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-black px-6 py-5">
          <div className="flex items-center gap-2">
            <BookText className="h-5 w-5 text-black" />
            <h2 className="text-xl font-black text-black">{template ? "Editar cláusula" : "Nueva cláusula"}</h2>
          </div>
          <button
            aria-label="Cerrar"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center border-2 border-black transition-colors hover:bg-black hover:text-white"
          >
            <X className="h-4 w-4 text-black" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-6 py-5 space-y-5">
          {/* Categoría */}
          <label className="block">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Categoría</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ClauseCategory)}
              className="mt-1.5 w-full border border-black/30 bg-white px-4 py-3 text-sm font-medium text-black transition-all focus:border-black focus:outline-none"
            >
              {(Object.keys(CATEGORY_LABEL) as ClauseCategory[]).map((c) => (
                <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>
              ))}
            </select>
          </label>

          {/* Título */}
          <label className="block">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Título *</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Cancelación por el artista"
              maxLength={120}
              className="mt-1.5 w-full border border-black/30 bg-white px-4 py-3 text-sm font-medium text-black placeholder:text-black/55 transition-all focus:border-black focus:outline-none"
            />
          </label>

          {/* Contenido */}
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Contenido *</span>
            <div className="mt-1.5">
              <TokenTextarea label="Contenido de la cláusula" rows={6} value={contentTemplate} onChange={setContentTemplate}
                placeholder="Texto de la cláusula…" />
            </div>
          </div>

          {/* Tipos aplicables */}
          <div>
            <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Tipos de contrato *</p>
            <div className="flex flex-wrap gap-2">
              {ALL_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleType(t)}
                  className={`border px-3 py-1.5 text-xs font-bold uppercase tracking-widest transition-all ${
                    applicableTypes.includes(t)
                      ? "border-black bg-black text-white"
                      : "border-black/30 bg-white text-black/70 hover:border-black hover:text-black"
                  }`}
                >
                  {TYPE_LABEL[t]}
                </button>
              ))}
            </div>
          </div>

          {/* Jurisdicción */}
          <label className="block">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Jurisdicción</span>
            <input
              type="text"
              value={jurisdictionScope ?? ""}
              onChange={(e) => setJurisdictionScope(e.target.value)}
              placeholder="Ej: ES"
              maxLength={10}
              className="mt-1.5 w-full border border-black/30 bg-white px-4 py-3 text-sm font-medium text-black placeholder:text-black/55 transition-all focus:border-black focus:outline-none"
            />
          </label>

          {error && (
            <p className={`px-4 py-3 text-center text-xs font-bold bg-white text-[#c42e00]`}>
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 border-t-2 border-black px-6 py-5">
          <button
            onClick={onClose}
            className="flex-1 border-2 border-black bg-white py-3 text-sm font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 border-2 border-black bg-black px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
          >
            {saving ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  )
}
