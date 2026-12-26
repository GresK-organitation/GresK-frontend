"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { editorialTabClass } from "@/components/ui/editorial"

export interface SectionTab {
  label: string
  href: string
}

/** Subnavegación entre rutas hermanas (p. ej. Salas | Proveedores) que comparten un único ítem del menú lateral. */
export function SectionTabs({ tabs }: { tabs: SectionTab[] }) {
  const pathname = usePathname()
  return (
    <nav className="mb-6 flex flex-wrap items-center gap-2" aria-label="Secciones">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={editorialTabClass(pathname === t.href || pathname.startsWith(t.href + "/"))}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  )
}

export const DIRECTORY_TABS: SectionTab[] = [
  { label: "Salas", href: "/promoter/venues" },
  { label: "Proveedores", href: "/promoter/suppliers" },
]

export const TOUR_TABS: SectionTab[] = [
  { label: "Giras", href: "/promoter/tours" },
  { label: "Equipo", href: "/promoter/crew" },
]
