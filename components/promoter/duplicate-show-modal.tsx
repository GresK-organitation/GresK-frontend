"use client"

import { useState } from "react"
import { X } from "lucide-react"
import { EDITORIAL_BTN_INVERSE, EDITORIAL_INPUT } from "@/components/ui/editorial"

export function DuplicateShowModal({
  defaultName,
  onClose,
  onConfirm,
}: {
  defaultName: string
  onClose: () => void
  onConfirm: (name: string) => void
}) {
  const [name, setName] = useState(defaultName)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-md border-2 border-black bg-white p-6">
        <div className="flex items-center justify-between border-b-2 border-black pb-3">
          <h2 className="font-sans text-xl font-black uppercase tracking-tight text-black">Duplicar show</h2>
          <button onClick={onClose} aria-label="Cerrar" className="flex h-8 w-8 items-center justify-center border-2 border-black hover:bg-black hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
          Crea un nuevo show en borrador con el mismo recinto, aforo y simulador de partida.
        </p>
        <label className="block mt-5">
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Nombre del nuevo show</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className={`mt-1.5 ${EDITORIAL_INPUT}`} />
        </label>
        <button
          onClick={() => name.trim() && onConfirm(name.trim())}
          disabled={!name.trim()}
          className={`mt-6 w-full ${EDITORIAL_BTN_INVERSE}`}
        >
          Duplicar
        </button>
      </div>
    </div>
  )
}
