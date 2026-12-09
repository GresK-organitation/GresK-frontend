"use client"

import Link from "next/link"
import { Plus } from "lucide-react"
import { SHOW_DRAFT_STORAGE_KEY } from "@/lib/api/shows"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"

/** Accesos directos a lo que la promotora hace cada día: una acción principal y las secundarias. */
export function QuickActions({ onNewTask }: { onNewTask: () => void }) {
  return (
    <nav aria-label="Acciones rápidas" className="mb-8 flex flex-wrap items-center gap-3">
      <Link
        href="/promoter/new-event?new=1"
        onClick={() => {
          try { localStorage.removeItem(SHOW_DRAFT_STORAGE_KEY) } catch { /* localStorage no disponible */ }
        }}
        className={EDITORIAL_BTN_INVERSE}
      >
        <Plus className="h-4 w-4" /> Nueva producción
      </Link>
      <Link href="/promoter/contracts/new" className={EDITORIAL_BTN}>Nuevo contrato</Link>
      <Link href="/promoter/riders/new?new=1" className={EDITORIAL_BTN}>Nuevo rider</Link>
      <button type="button" onClick={onNewTask} className={EDITORIAL_BTN}>Nueva tarea</button>
      <Link href="/promoter/bookings" className={EDITORIAL_BTN}>Reservar una fecha</Link>
    </nav>
  )
}
