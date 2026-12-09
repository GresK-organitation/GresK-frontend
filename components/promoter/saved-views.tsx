"use client"

import { useState } from "react"
import { X } from "lucide-react"
import { useLocalPref } from "@/lib/dashboard/use-local-pref"
import { EDITORIAL_BTN } from "@/components/ui/editorial"

export interface SavedView<T> {
  id: string
  label: string
  state: T
}

const NO_VIEWS: never[] = []
const MAX_USER_VIEWS = 8

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Vistas de una lista: atajos ya preparados (`builtIn`) y las que la promotora guarda con su combinación de
 * filtros (en este navegador). Pulsar una aplica sus filtros; la activa se marca. `defaultState` es la lista sin tocar.
 */
export function SavedViews<T>({
  storageKey,
  builtIn,
  current,
  defaultState,
  onApply,
}: {
  storageKey: string
  builtIn: SavedView<T>[]
  current: T
  defaultState: T
  onApply: (state: T) => void
}) {
  const [userViews, setUserViews] = useLocalPref<SavedView<T>[]>(`gresk_views_${storageKey}_v1`, NO_VIEWS as SavedView<T>[])
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState("")

  const all = [...builtIn, ...userViews]
  const activeId = all.find((v) => same(v.state, current))?.id
  const canSave = !activeId && !same(current, defaultState) && userViews.length < MAX_USER_VIEWS

  function save() {
    const label = name.trim()
    if (!label) return
    setUserViews((prev) => [...prev, { id: `u-${Date.now()}`, label, state: current }])
    setName("")
    setNaming(false)
  }

  const chip = (on: boolean) =>
    `inline-flex items-center gap-1.5 border px-3 py-1.5 text-sm font-semibold transition-colors ${
      on ? "border-black bg-black text-white" : "border-black/40 bg-white text-black hover:border-black"
    }`

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Vistas guardadas">
      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Vistas:</span>
      {builtIn.map((v) => (
        <button key={v.id} onClick={() => onApply(v.state)} aria-pressed={activeId === v.id} className={chip(activeId === v.id)}>
          {v.label}
        </button>
      ))}
      {userViews.map((v) => (
        <span key={v.id} className={chip(activeId === v.id)}>
          <button onClick={() => onApply(v.state)} aria-pressed={activeId === v.id}>{v.label}</button>
          <button
            onClick={() => setUserViews((prev) => prev.filter((x) => x.id !== v.id))}
            aria-label={`Borrar la vista ${v.label}`}
            className="opacity-60 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </span>
      ))}

      {naming ? (
        <form
          onSubmit={(e) => { e.preventDefault(); save() }}
          className="flex items-center gap-2"
        >
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape") { setNaming(false); setName("") } }}
            maxLength={30}
            placeholder="Nombre de la vista"
            aria-label="Nombre de la vista"
            className="border border-black bg-white px-3 py-1.5 text-sm text-black outline-none focus:bg-[#F4F1EA]"
          />
          <button type="submit" disabled={!name.trim()} className={`${EDITORIAL_BTN} px-3 py-1.5`}>Guardar</button>
        </form>
      ) : (
        canSave && (
          <button onClick={() => setNaming(true)} className="text-sm font-semibold text-black/65 underline underline-offset-4 hover:text-black">
            Guardar esta vista
          </button>
        )
      )}
    </div>
  )
}
