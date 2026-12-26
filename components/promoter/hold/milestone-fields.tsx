import { Plus, Trash2 } from "lucide-react"
import type { MilestoneBlueprint } from "@/lib/api/types/booking"

export function MilestoneFields({ milestones, onChange }: {
  milestones: MilestoneBlueprint[]
  onChange: (milestones: MilestoneBlueprint[]) => void
}) {
  function updateMilestone(index: number, patch: Partial<MilestoneBlueprint>) {
    onChange(milestones.map((m, i) => (i === index ? { ...m, ...patch } : m)))
  }

  function addMilestone() {
    onChange([...milestones, { type: "CUSTOM", title: "", offsetDays: -7 }])
  }

  function removeMilestone(index: number) {
    onChange(milestones.filter((_, i) => i !== index))
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Hitos</p>
        <button
          onClick={addMilestone}
          className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:text-[#c42e00]"
        >
          <Plus className="h-3 w-3" />
          Añadir
        </button>
      </div>
      <div className="space-y-2">
        {milestones.map((m, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              aria-label="Título del hito"
              type="text"
              value={m.title}
              onChange={(e) => updateMilestone(i, { title: e.target.value })}
              placeholder="Título del hito"
              className="flex-1 px-3 py-2 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
            />
            <input
              aria-label="Días respecto al evento (negativo = antes)"
              type="number"
              value={m.offsetDays}
              onChange={(e) => updateMilestone(i, { offsetDays: Number(e.target.value) })}
              title="Días respecto al evento (negativo = antes)"
              className="w-20 px-3 py-2 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            />
            <button
              aria-label="Quitar hito"
              onClick={() => removeMilestone(i)}
              className="flex h-8 w-8 shrink-0 items-center justify-center border border-black text-black transition-colors hover:bg-[#FF3B00]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
