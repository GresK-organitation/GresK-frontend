"use client"

import { useState } from "react"
import { Plus, X } from "lucide-react"
import type { JournalCriterion } from "@/lib/api/types/journal"

interface Props {
  criteria: JournalCriterion[]
  onChange: (criteria: JournalCriterion[]) => void
}

export function RatingCriteriaEditor({ criteria, onChange }: Props) {
  const [label, setLabel] = useState("")

  function addCriterion() {
    const trimmed = label.trim()
    if (!trimmed || criteria.some((c) => c.label === trimmed)) return
    onChange([...criteria, { label: trimmed, value: 3 }])
    setLabel("")
  }

  function updateValue(index: number, value: number) {
    onChange(criteria.map((c, i) => (i === index ? { ...c, value } : c)))
  }

  function removeCriterion(index: number) {
    onChange(criteria.filter((_, i) => i !== index))
  }

  return (
    <div>
      {criteria.length > 0 && (
        <div className="space-y-2">
          {criteria.map((c, i) => (
            <div key={`${c.label}-${i}`} className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3">
              <span className="flex-1 truncate text-sm font-bold text-black">{c.label}</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => updateValue(i, v)}
                    className={`h-7 w-7 rounded-full text-xs font-bold transition-all ${
                      v <= c.value ? "bg-black text-white" : "border border-gray-300 bg-white text-gray-500"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <button aria-label={`Quitar ${c.label}`} type="button" onClick={() => removeCriterion(i)} className="text-gray-500 hover:text-black">
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="mt-3 flex items-center gap-2 rounded-2xl border border-gray-200 bg-white p-3 focus-within:border-black">
        <input
          aria-label="Criterio nuevo"
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              addCriterion()
            }
          }}
          placeholder="Ej: Sonido, Ambiente…"
          maxLength={60}
          className="flex-1 bg-transparent text-sm text-black placeholder:text-gray-500 focus:outline-none"
        />
        <button
          aria-label="Añadir criterio"
          type="button"
          onClick={addCriterion}
          disabled={!label.trim()}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-black text-white disabled:bg-gray-200 disabled:text-gray-400"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
