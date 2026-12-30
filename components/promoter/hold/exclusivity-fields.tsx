import type { ReactNode } from "react"
import { AlertTriangle } from "lucide-react"
import type { ExclusivityConflict } from "@/lib/api/types/booking"

export interface Exclusivity {
  daysBefore: number
  daysAfter: number
  /** Vacío = sin radio. */
  radiusKm: string
}

/** Exclusividad territorial y los conflictos que provoca con otras reservas del artista. */
export function ExclusivityFields({ value, onChange, checking, conflicts, force, onForce }: {
  value: Exclusivity
  onChange: (change: Partial<Exclusivity>) => void
  checking: boolean
  conflicts: ExclusivityConflict[]
  force: boolean
  onForce: (force: boolean) => void
}) {
  return (
    <div>
      <p className="mb-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
        Exclusividad territorial
      </p>
      <div className="grid grid-cols-3 gap-2">
        <label className="block">
          <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/65">Días antes</span>
          <input
            type="number"
            min={0}
            value={value.daysBefore}
            onChange={(e) => onChange({ daysBefore: Number(e.target.value) })}
            className="mt-1 w-full px-3 py-2 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
          />
        </label>
        <label className="block">
          <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/65">Días después</span>
          <input
            type="number"
            min={0}
            value={value.daysAfter}
            onChange={(e) => onChange({ daysAfter: Number(e.target.value) })}
            className="mt-1 w-full px-3 py-2 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
          />
        </label>
        <label className="block">
          <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/65">Radio (km)</span>
          <input
            type="number"
            min={0}
            value={value.radiusKm}
            onChange={(e) => onChange({ radiusKm: e.target.value })}
            placeholder="—"
            className="mt-1 w-full px-3 py-2 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
          />
        </label>
      </div>

      {checking && (
        <p className="mt-2 font-mono text-[11px] text-black/65">Comprobando conflictos...</p>
      )}

      {conflicts.length > 0 && (
        <ConflictsNotice conflicts={conflicts}>
          <label className="mt-3 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-black">
            <input
              type="checkbox"
              className="accent-black"
              checked={force}
              onChange={(e) => onForce(e.target.checked)}
            />
            Forzar de todas formas
          </label>
        </ConflictsNotice>
      )}
    </div>
  )
}

/** Con qué otras fechas del artista choca. */
export function ConflictsNotice({ conflicts, children }: { conflicts: ExclusivityConflict[]; children?: ReactNode }) {
  return (
    <div role="status" className="mt-3 border-2 border-[#FF3B00] bg-white p-4">
      <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        Conflictos de exclusividad detectados
      </div>
      <ul className="mt-2 space-y-1 font-mono text-[11px] text-black/70">
        {conflicts.map((c) => (
          <li key={c.conflictingBookingId}>
            {c.venueName} ({new Date(c.eventDate).toLocaleDateString("es-ES")})
          </li>
        ))}
      </ul>
      {children}
    </div>
  )
}
