import { ChevronDown, ChevronUp } from "lucide-react"
import { EDITORIAL_CARD } from "@/components/ui/editorial"

export interface DashboardPrefs {
  order: string[]
  hidden: string[]
}

/** Panel para ocultar y reordenar los bloques del dashboard (se guarda en el navegador). */
export function CustomizePanel({
  blocks,
  prefs,
  onChange,
}: {
  blocks: { id: string; label: string }[]
  prefs: DashboardPrefs
  onChange: (next: DashboardPrefs) => void
}) {
  const move = (id: string, dir: -1 | 1) => {
    const i = prefs.order.indexOf(id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= prefs.order.length) return
    const order = [...prefs.order]
    ;[order[i], order[j]] = [order[j], order[i]]
    onChange({ ...prefs, order })
  }
  const toggle = (id: string) =>
    onChange({ ...prefs, hidden: prefs.hidden.includes(id) ? prefs.hidden.filter((h) => h !== id) : [...prefs.hidden, id] })

  return (
    <div className={`mb-8 p-5 ${EDITORIAL_CARD}`}>
      <h2 className="text-lg font-extrabold text-black">Qué ver en el Inicio</h2>
      <p className="mb-3 mt-0.5 text-sm text-black/65">
        Marca lo que quieres ver y cambia el orden con las flechas. Se guarda solo en este navegador.
      </p>
      <ul className="divide-y divide-black/15">
        {prefs.order.map((id, i) => {
          const b = blocks.find((x) => x.id === id)
          if (!b) return null
          return (
            <li key={id} className="flex items-center gap-3 py-2">
              <label className="flex flex-1 cursor-pointer items-center gap-3 text-sm font-semibold text-black">
                <input type="checkbox" checked={!prefs.hidden.includes(id)} onChange={() => toggle(id)} className="h-4 w-4 accent-black" />
                {b.label}
              </label>
              <button
                onClick={() => move(id, -1)}
                disabled={i === 0}
                aria-label={`Subir ${b.label}`}
                className="text-black/65 hover:text-black disabled:opacity-30"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
              <button
                onClick={() => move(id, 1)}
                disabled={i === prefs.order.length - 1}
                aria-label={`Bajar ${b.label}`}
                className="text-black/65 hover:text-black disabled:opacity-30"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
