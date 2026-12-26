"use client"

import { useEffect, useId, useRef, useState } from "react"
import { GLOSSARY, type GlossaryTerm } from "@/lib/glossary"

const TIP_WIDTH = 256

/**
 * Pequeño "?" con la explicación de un término del glosario. Con ratón se abre al pasar el cursor; al pulsar
 * (o con Enter/Espacio) queda fijo, así funciona también con teclado y táctil. Se cierra con Esc o fuera.
 */
export function HelpTip({ term, className = "" }: { term: GlossaryTerm; className?: string }) {
  const entry = GLOSSARY[term]
  const [hover, setHover] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [alignRight, setAlignRight] = useState(false)
  const open = hover || pinned
  const boxRef = useRef<HTMLSpanElement>(null)
  const id = useId()

  const close = () => { setHover(false); setPinned(false) }
  // Si no cabe hacia la derecha (móvil o término junto al borde), se abre hacia la izquierda.
  const place = () => {
    const left = boxRef.current?.getBoundingClientRect().left ?? 0
    setAlignRight(left + TIP_WIDTH > window.innerWidth)
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) close()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close()
    }
    document.addEventListener("mousedown", onDown)
    document.addEventListener("touchstart", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("touchstart", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <span
      ref={boxRef}
      className={`relative inline-flex align-middle ${className}`}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") { place(); setHover(true) } }}
      onPointerLeave={() => setHover(false)}
    >
      <button
        type="button"
        aria-label={`¿Qué es ${entry.label}?`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          if (pinned) return close()
          place()
          setPinned(true)
        }}
        className="inline-flex h-5 w-5 items-center justify-center border border-black bg-white text-xs font-bold leading-none text-black transition-colors hover:bg-black hover:text-white"
      >
        ?
      </button>
      {open && (
        // El relleno superior une el "?" con el cuadro: el cursor puede llegar a él sin que se cierre.
        <span id={id} role="tooltip" className={`absolute top-full z-50 block w-64 pt-2 ${alignRight ? "right-0" : "left-0"}`}>
          <span className="block border-2 border-black bg-white p-3 text-left font-sans normal-case tracking-normal shadow-none">
            <span className="block text-sm font-bold text-black">{entry.label}</span>
            <span className="mt-1 block text-sm font-normal leading-snug text-black/80">{entry.text}</span>
          </span>
        </span>
      )}
    </span>
  )
}
