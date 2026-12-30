"use client"

import { useState } from "react"
import Link from "next/link"
import { Loader2, MoreHorizontal, Search, SlidersHorizontal } from "lucide-react"
import { EDITORIAL_BTN, EDITORIAL_CARD, editorialTabClass } from "@/components/ui/editorial"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

/** Piezas comunes de las listas de Contratos y Riders: pestañas, buscador, filtros, avisos y menú de fila. */

export const FILTER_FIELD =
  "w-full border border-black bg-white px-3 py-2 text-sm text-black outline-none focus:bg-[#F4F1EA]"

/** Minúsculas y sin tildes, para que "cancion" encuentre "Canción". */
export function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
}

export function ListToolbar<T extends string>({
  tabs,
  tab,
  onTab,
  query,
  onQuery,
  searchLabel,
  activeFilters,
  onClearFilters,
  children,
}: {
  tabs: { id: T; label: string; count: number }[]
  tab: T
  onTab: (id: T) => void
  query: string
  onQuery: (q: string) => void
  searchLabel: string
  /** Cuántos filtros del panel están puestos. */
  activeFilters: number
  onClearFilters: () => void
  /** Contenido del panel «Filtros». */
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="mb-6 space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Estado">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => onTab(t.id)} aria-pressed={tab === t.id} className={editorialTabClass(tab === t.id)}>
            {t.label} <span className="ml-1 opacity-65">{t.count}</span>
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 border border-black bg-white px-3 focus-within:bg-[#F4F1EA]">
          <Search className="h-4 w-4 shrink-0 text-black/65" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={searchLabel}
            aria-label={searchLabel}
            className="w-full bg-transparent py-2 text-sm text-black outline-none"
          />
        </label>
        <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className={`${EDITORIAL_BTN} shrink-0`}>
          <SlidersHorizontal className="h-4 w-4" />
          Filtros{activeFilters > 0 ? ` (${activeFilters})` : ""}
        </button>
      </div>

      {open && (
        <div className={`space-y-4 p-4 ${EDITORIAL_CARD}`}>
          {children}
          {activeFilters > 0 && (
            <button onClick={onClearFilters} className="text-sm font-semibold underline underline-offset-4">
              Quitar filtros
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export interface AttentionItem {
  id: string
  title: string
  detail: string
  href: string
  cta: string
}

const MAX_ATTENTION = 3

/** «Necesita tu atención»: como mucho tres avisos, los más urgentes primero. */
export function AttentionStrip({ items }: { items: AttentionItem[] }) {
  const [all, setAll] = useState(false)
  if (items.length === 0) return null
  const shown = all ? items : items.slice(0, MAX_ATTENTION)

  return (
    <section aria-label="Necesita tu atención" className="mb-6 border-2 border-[#FF3B00] bg-white">
      <p className="border-b border-[#FF3B00] px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black">
        Necesita tu atención · {items.length}
      </p>
      <ul className="divide-y divide-black/15">
        {shown.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-black">{item.title}</p>
              <p className="text-xs text-black/70">{item.detail}</p>
            </div>
            <Link href={item.href} className="shrink-0 text-sm font-semibold underline underline-offset-4">
              {item.cta} →
            </Link>
          </li>
        ))}
      </ul>
      {items.length > MAX_ATTENTION && (
        <button onClick={() => setAll((v) => !v)} className="w-full border-t border-black/15 px-4 py-2 text-sm font-semibold">
          {all ? "Ver menos" : `Ver los ${items.length}`}
        </button>
      )}
    </section>
  )
}

export interface RowAction {
  label: string
  onSelect: () => void
  disabled?: boolean
  /** Por qué está desactivada. */
  hint?: string
}

/** Menú «⋯» de una fila: las acciones secundarias, con texto. */
export function RowMenu({ label, actions, busy }: { label: string; actions: RowAction[]; busy?: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          aria-label={`Más acciones de ${label}`}
          disabled={busy}
          className="border-2 border-black bg-white p-2 transition-colors hover:bg-black hover:text-white disabled:opacity-40"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56 rounded-none border-2 border-black bg-white">
        {actions.map((a) => (
          <DropdownMenuItem key={a.label} onSelect={a.onSelect} disabled={a.disabled} className="block rounded-none text-sm font-semibold">
            {a.label}
            {a.disabled && a.hint && <span className="block text-xs font-normal">{a.hint}</span>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
