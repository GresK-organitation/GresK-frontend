"use client"

import { useState } from "react"
import { X, BookText, Loader2 } from "lucide-react"
import { useLoad } from "@/hooks/use-load"
import { errorMessage } from "@/lib/toast"
import { getClauseTemplates } from "@/lib/api/contract"
import type { ContractType } from "@/lib/api/types/contract"

interface Props {
  contractType: ContractType
  onClose: () => void
  onInsert: (templates: { title: string; content: string }[]) => void
}

export function ClauseTemplatePickerModal({ contractType, onClose, onInsert }: Props) {
  const { data: templates = [], error, loading } = useLoad(contractType, () => getClauseTemplates(contractType))
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  function toggle(id: string) {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
  }

  function handleInsert() {
    const chosen = templates.filter((t) => selectedIds.includes(t.id))
    onInsert(chosen.map((t) => ({ title: t.title, content: t.contentTemplate })))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-lg border-2 border-black bg-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-black px-6 py-5">
          <div className="flex items-center gap-2">
            <BookText className="h-5 w-5 text-black" />
            <h2 className="text-xl font-black text-black">Insertar cláusulas</h2>
          </div>
          <button
            aria-label="Cerrar"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center border-2 border-black transition-colors hover:bg-black hover:text-white"
          >
            <X className="h-4 w-4 text-black" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-6 py-5 space-y-3">
          {loading && (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-black/60" />
            </div>
          )}

          {!loading && error && (
            <p className={`px-4 py-3 text-center text-xs font-bold bg-white text-[#c42e00]`}>
              {errorMessage(error, "Error al cargar las cláusulas")}
            </p>
          )}

          {!loading && !error && templates.length === 0 && (
            <p className="py-10 text-center font-mono text-[11px] text-black/65">No hay cláusulas disponibles para este tipo de contrato</p>
          )}

          {templates.map((t) => (
            <label
              key={t.id}
              className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                selectedIds.includes(t.id) ? "border-black bg-[#F4F1EA]" : "border-black/30 hover:border-black"
              }`}
            >
              <input
                type="checkbox"
                checked={selectedIds.includes(t.id)}
                onChange={() => toggle(t.id)}
                className="mt-1 accent-black"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-black">{t.title}</p>
                  {t.systemDefault && (
                    <span className="border border-black/30 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-black/65">
                      Sistema
                    </span>
                  )}
                </div>
                <p className="mt-1 line-clamp-2 font-mono text-[11px] text-black/60">{t.contentTemplate}</p>
              </div>
            </label>
          ))}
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
            onClick={handleInsert}
            disabled={selectedIds.length === 0}
            className="flex-1 border-2 border-black bg-black px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
          >
            Insertar ({selectedIds.length})
          </button>
        </div>
      </div>
    </div>
  )
}
