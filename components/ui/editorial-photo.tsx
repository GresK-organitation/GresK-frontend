"use client"

import { useState } from "react"
import Image from "next/image"

interface Props {
  src: string | null | undefined
  alt?: string
  className?: string
  sizes?: string
  /** Duotono: foto en B/N con naranja multiplicado encima (solo para héroes). */
  tint?: boolean
  /** Carga inmediata, para la foto que se ve al abrir la pantalla. */
  eager?: boolean
}

/**
 * Foto editorial: siempre en blanco y negro y a sangre dentro de un padre `relative`.
 * Si no hay `src` o falla la carga no pinta nada, así el fondo del padre hace de fallback.
 */
export function EditorialPhoto({ src, alt = "", className = "", sizes = "(max-width: 768px) 100vw, 768px", tint = false, eager = false }: Props) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) return null

  return (
    <>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
        onError={() => setFailed(true)}
        className={`object-cover grayscale ${className}`}
      />
      {tint && <div className="absolute inset-0 bg-[#FF3B00] mix-blend-multiply" />}
    </>
  )
}
