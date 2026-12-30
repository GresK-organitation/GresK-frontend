import { Plus, Trash2 } from "lucide-react"
import { EDITORIAL_CARD } from "@/components/ui/editorial"
import { StagePlotEditor } from "@/components/promoter/stage-plot-editor"
import type { ReactNode } from "react"
import type { RiderDraft } from "./draft"

const FIELD = "w-full border border-black bg-white px-3 py-2 text-sm text-black outline-none focus:bg-[#F4F1EA]"

/** Escenario, prueba de sonido, equipo y notas. Los ítems llegan como hijos. */
export function TechnicalSection({ draft, change, children }: {
  draft: RiderDraft
  change: (patch: Partial<RiderDraft>) => void
  children: ReactNode
}) {
  return (
    <div className="space-y-6">
      {children}

      <section className={`space-y-4 p-5 ${EDITORIAL_CARD}`}>
        <p className="text-base font-black text-black">Escenario</p>
        <div className="grid gap-3 sm:grid-cols-4">
          <NumberField label="Ancho (m)" value={draft.width} onChange={(width) => change({ width })} />
          <NumberField label="Fondo (m)" value={draft.depth} onChange={(depth) => change({ depth })} />
          <NumberField label="Altura mín. (m)" value={draft.height} onChange={(height) => change({ height })} />
          <NumberField label="Tomas de corriente" value={draft.outlets} onChange={(outlets) => change({ outlets })} />
        </div>
        <label className="flex items-center gap-2 text-sm text-black">
          <input type="checkbox" checked={draft.drumRiser} onChange={(e) => change({ drumRiser: e.target.checked })} className="accent-black" />
          Necesita tarima de batería
        </label>
        <div>
          <p className="mb-2 text-sm font-semibold text-black">Plano del escenario</p>
          <StagePlotEditor elements={draft.stageElements} onChange={(stageElements) => change({ stageElements })} />
        </div>
      </section>

      <section className={`space-y-3 p-5 ${EDITORIAL_CARD}`}>
        <p className="text-base font-black text-black">Prueba de sonido</p>
        <div className="sm:w-48"><NumberField label="Duración (min)" value={draft.soundCheckMinutes} onChange={(soundCheckMinutes) => change({ soundCheckMinutes })} /></div>
        <textarea aria-label="Notas de la prueba de sonido" rows={3} value={draft.soundCheckNotes}
          onChange={(e) => change({ soundCheckNotes: e.target.value })} placeholder="Condiciones de la prueba…" className={`resize-y ${FIELD}`} />
      </section>

      <section className={`space-y-3 p-5 ${EDITORIAL_CARD}`}>
        <p className="text-base font-black text-black">Equipo que viaja con el artista</p>
        {draft.staff.map((member, i) => (
          <div key={i} className="flex items-center gap-2">
            <input aria-label="Función" placeholder="Función" value={member.role} className={FIELD}
              onChange={(e) => change({ staff: draft.staff.map((s, x) => (x === i ? { ...s, role: e.target.value } : s)) })} />
            <input aria-label="Nombre" placeholder="Nombre" value={member.name} className={FIELD}
              onChange={(e) => change({ staff: draft.staff.map((s, x) => (x === i ? { ...s, name: e.target.value } : s)) })} />
            <button type="button" aria-label="Quitar persona" onClick={() => change({ staff: draft.staff.filter((_, x) => x !== i) })}
              className="text-black/60 hover:text-[#c42e00]">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => change({ staff: [...draft.staff, { role: "", name: "" }] })}
          className="flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
          <Plus className="h-4 w-4" /> Añadir persona
        </button>
      </section>

      <NotesField
        label="Notas técnicas"
        value={draft.technicalNotes}
        onChange={(technicalNotes) => change({ technicalNotes })}
        placeholder="Cualquier detalle que no encaje en un ítem…"
      />
    </div>
  )
}

function NumberField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm font-semibold text-black">
      {label}
      <input type="number" min={0} step="any" value={value} onChange={(e) => onChange(e.target.value)} className={`mt-1 ${FIELD}`} />
    </label>
  )
}

export function NotesField({ label, value, onChange, placeholder }: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder: string
}) {
  return (
    <label className={`block p-5 text-sm font-semibold text-black ${EDITORIAL_CARD}`}>
      {label}
      <textarea rows={4} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`mt-2 resize-y font-normal ${FIELD}`} />
    </label>
  )
}
