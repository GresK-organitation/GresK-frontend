"use client"

import type { TourDetailsPayload } from "@/lib/api/types/logistics"
import { Field, FIELD } from "@/components/promoter/show/expenses/parts"

export type TourDraft = Omit<TourDetailsPayload, "notes"> & { notes: string }

/** Nombre, fechas y notas: lo mismo al crear una gira que al cambiarla. */
export function TourFields({ value, onChange }: { value: TourDraft; onChange: (change: Partial<TourDraft>) => void }) {
  return (
    <div className="space-y-4">
      <Field label="Nombre de la gira">
        <input required maxLength={255} value={value.name} onChange={(e) => onChange({ name: e.target.value })} className={FIELD} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Empieza" hint="El día que sale el grupo.">
          <input required type="date" value={value.startDate} onChange={(e) => onChange({ startDate: e.target.value })} className={FIELD} />
        </Field>
        <Field label="Termina" hint="El día que vuelve.">
          <input required type="date" min={value.startDate} value={value.endDate} onChange={(e) => onChange({ endDate: e.target.value })} className={FIELD} />
        </Field>
      </div>
      <Field label="Notas (opcional)">
        <textarea rows={3} maxLength={5000} value={value.notes} onChange={(e) => onChange({ notes: e.target.value })} className={FIELD} />
      </Field>
    </div>
  )
}
