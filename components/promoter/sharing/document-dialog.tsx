"use client"

import { X } from "lucide-react"

/** Cuadro de las acciones sobre un documento (enviar, compartir, firmar): ModalA11y le da foco, Tab atrapado y cierre con Esc (usa el botón «Cerrar»). */
export function DocumentDialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col border-2 border-black bg-white">
        <div className="flex items-start justify-between gap-3 border-b-2 border-black px-5 py-4">
          <h2 className="text-lg font-black text-black">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="border-2 border-black p-1 hover:bg-black hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-4 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  )
}

export const FIELD = "w-full border border-black bg-white px-3 py-2 text-sm text-black outline-none focus:bg-[#F4F1EA]"

export const VALIDITY: [number, string][] = [[7, "7 días"], [30, "30 días"], [90, "90 días"], [0, "Sin caducidad"]]
