"use client"

import { Search } from "lucide-react"
import { usePromoterCommands } from "@/components/promoter/command-palette"

/**
 * "Buscador" de la barra superior: un botón con aspecto de campo que abre la paleta de comandos
 * (la misma que ⌘K y `/`), así hay un solo sitio donde buscar y ejecutar acciones.
 */
export function CommandPaletteButton() {
  const { openPalette } = usePromoterCommands()
  return (
    <button
      type="button"
      onClick={() => openPalette("all")}
      aria-label="Buscar o ejecutar una acción"
      className="flex max-w-sm flex-1 items-center gap-2 border border-black bg-white px-3 py-1.5 text-left transition-colors hover:bg-[#F4F1EA]"
    >
      <Search className="h-3.5 w-3.5 shrink-0 text-black" aria-hidden />
      <span className="min-w-0 flex-1 truncate text-sm text-black/55">Buscar o crear…</span>
      <kbd className="hidden shrink-0 border border-black/30 px-1.5 font-mono text-[11px] text-black/55 sm:block">⌘K</kbd>
    </button>
  )
}
