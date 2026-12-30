"use client"

import { useState } from "react"
import { changeTicketVat } from "@/lib/api/event"
import { percent } from "@/lib/promoter/expenses"
import { errorMessage, toast } from "@/lib/toast"

/** El 10 % es el de los conciertos; el 0 %, el de un acto exento. */
const RATES = [10, 21, 0]

/** El IVA que lleva dentro el precio de la entrada: con él se calcula lo que de verdad ingresa la promotora. */
export function TicketVatSelect({ eventId, rate, onChanged }: { eventId: string; rate: number; onChanged: () => void }) {
  const [saving, setSaving] = useState(false)
  const options = RATES.includes(rate) ? RATES : [rate, ...RATES]

  async function change(next: number) {
    setSaving(true)
    try {
      await changeTicketVat(eventId, next)
      onChanged()
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo cambiar el IVA de la entrada."))
    } finally {
      setSaving(false)
    }
  }

  return (
    <label className="flex flex-wrap items-center gap-2 text-sm text-black/80">
      IVA de la entrada
      <select
        value={rate}
        disabled={saving}
        onChange={(e) => change(Number(e.target.value))}
        className="min-h-11 border border-black bg-white px-2 py-1 text-base text-black disabled:opacity-50"
      >
        {options.map((r) => <option key={r} value={r}>{r === 0 ? "Exenta" : percent(r)}</option>)}
      </select>
    </label>
  )
}
