import Link from "next/link"

type LinkStatus = "UNASSIGNED" | "LINKED" | "GENERAL"

/**
 * Etiqueta de a qué producción pertenece un email o contrato: nombre de la producción (enlace a su ficha),
 * "General" o "Sin asignar" (enlace a la cola). Así se ve el vínculo en cualquier lista.
 */
export function ShowChip({
  showId,
  linkStatus,
  names,
  asLink = true,
}: {
  showId: string | null | undefined
  linkStatus: LinkStatus | undefined
  names: Map<string, string> | null
  /** false cuando el chip va dentro de una fila que ya es un botón (no se pueden anidar enlaces). */
  asLink?: boolean
}) {
  const base = "inline-flex max-w-[14rem] items-center truncate border px-2 py-0.5 text-xs font-semibold"

  if (showId) {
    const name = names?.get(showId)
    if (!asLink) return <span className={`${base} border-black bg-white text-black`}>{name ?? "Producción"}</span>
    return (
      <Link href={`/promoter/shows/${showId}`} onClick={(e) => e.stopPropagation()}
        className={`${base} border-black bg-white text-black hover:bg-black hover:text-white`}>
        {name ?? "Producción"}
      </Link>
    )
  }
  if (linkStatus === "GENERAL") {
    return <span className={`${base} border-black/40 bg-white text-black/65`}>General</span>
  }
  if (linkStatus === "UNASSIGNED") {
    if (!asLink) return <span className={`${base} border-[#FF3B00] bg-white text-[#c42e00]`}>Sin asignar</span>
    return (
      <Link href="/promoter/unassigned" onClick={(e) => e.stopPropagation()}
        className={`${base} border-[#FF3B00] bg-white text-[#c42e00] hover:bg-[#FF3B00] hover:text-black`}>
        Sin asignar
      </Link>
    )
  }
  return null
}
