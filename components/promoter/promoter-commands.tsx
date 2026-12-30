"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { X } from "lucide-react"
import { CommandPalette, CommandsContext, type PaletteMode } from "@/components/promoter/command-palette"

/** Atajos del panel: la ayuda los lista tal cual, para que lo que se documenta sea lo que existe. */
export const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ["⌘ K", "Ctrl K"], label: "Abrir la paleta: buscar o ejecutar una acción" },
  { keys: ["/"], label: "Buscar producciones, artistas, contratos y emails" },
  { keys: ["C"], label: "Crear: producción, contrato, tarea o artista" },
  { keys: ["N"], label: "Nueva tarea" },
  { keys: ["?"], label: "Ver esta lista de atajos" },
  { keys: ["Esc"], label: "Cerrar lo que esté abierto" },
]

function isTypingTarget(t: EventTarget | null) {
  const el = t as HTMLElement | null
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)
}

/**
 * Proveedor de la paleta de comandos y de los atajos de teclado del panel. Las teclas sueltas (/, C, N, ?) solo
 * actúan fuera de campos de texto y sin modificadores; ⌘K / Ctrl+K funciona siempre.
 */
export function PromoterCommands({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [mode, setMode] = useState<PaletteMode>("all")
  const [helpOpen, setHelpOpen] = useState(false)

  const openPalette = useCallback((m: PaletteMode = "all") => {
    setMode(m)
    setHelpOpen(false)
    setPaletteOpen(true)
  }, [])
  const openHelp = useCallback(() => {
    setPaletteOpen(false)
    setHelpOpen(true)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        if (paletteOpen) setPaletteOpen(false)
        else openPalette("all")
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target) || paletteOpen || helpOpen) return
      if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
        // "?" es Mayús + "/" en teclados anglosajones: según el sistema llega como una u otra.
        e.preventDefault()
        openHelp()
      } else if (e.key === "/") {
        e.preventDefault()
        openPalette("all")
      } else if (e.key === "c" || e.key === "C") {
        e.preventDefault()
        openPalette("create")
      } else if ((e.key === "n" || e.key === "N") && pathname !== "/promoter") {
        // En el Inicio la tecla N la gestiona la propia página (abre el formulario sin cambiar de ruta).
        e.preventDefault()
        router.push("/promoter?nueva-tarea=1")
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [paletteOpen, helpOpen, openPalette, openHelp, pathname, router])

  const value = useMemo(() => ({ openPalette, openHelp }), [openPalette, openHelp])

  return (
    <CommandsContext.Provider value={value}>
      {children}
      <CommandPalette open={paletteOpen} mode={mode} onClose={() => setPaletteOpen(false)} onOpenHelp={openHelp} />
      {helpOpen && <ShortcutsHelp onClose={() => setHelpOpen(false)} />}
    </CommandsContext.Provider>
  )
}

function ShortcutsHelp({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 px-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Atajos de teclado" onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-md border-2 border-black bg-white">
        <div className="flex items-center justify-between border-b-2 border-black p-4">
          <h2 className="text-xl font-extrabold text-black">Atajos de teclado</h2>
          <button onClick={onClose} aria-label="Cerrar" className="flex h-8 w-8 items-center justify-center border-2 border-black hover:bg-black hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className="divide-y divide-black/15">
          {SHORTCUTS.map((s) => (
            <li key={s.label} className="flex items-center justify-between gap-4 px-4 py-3">
              <span className="text-sm text-black">{s.label}</span>
              <span className="flex shrink-0 items-center gap-1">
                {s.keys.map((k, i) => (
                  <span key={k} className="flex items-center gap-1">
                    {i > 0 && <span className="text-xs text-black/55">o</span>}
                    <kbd className="border border-black px-1.5 py-0.5 font-mono text-xs font-bold text-black">{k}</kbd>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
