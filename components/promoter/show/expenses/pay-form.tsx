"use client"

import { useState } from "react"
import { payExpenses } from "@/lib/api/expense"
import type { Expense, ExpenseRegister } from "@/lib/api/types/expense"
import { eur, formatIban } from "@/lib/promoter/expenses"
import { errorMessage, toast } from "@/lib/toast"
import { EDITORIAL_BTN_INVERSE, EDITORIAL_CARD } from "@/components/ui/editorial"
import { Field, FIELD, TEXT_BTN } from "./parts"

const METHODS = ["Transferencia", "Efectivo", "Tarjeta", "Domiciliación", "Otro"]

function localToday() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** Datos para pagar desde el banco y, después, anotarlo. Gresk no mueve el dinero. */
export function PayForm({ showId, expenses, currency, onPaid }: {
  showId: string
  expenses: Expense[]
  currency: string
  onPaid: (register: ExpenseRegister) => void
}) {
  const [method, setMethod] = useState(METHODS[0])
  const [date, setDate] = useState(localToday)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const money = (n: number) => eur(n, currency)
  const total = expenses.reduce((n, e) => n + (e.nextPayment?.amount ?? 0), 0)
  const withoutIban = method === "Transferencia" ? expenses.filter((e) => !e.iban) : []

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(`${what} copiado.`)
    } catch {
      toast.error("No se pudo copiar. Selecciónalo y cópialo a mano.")
    }
  }

  async function save(ev: React.FormEvent) {
    ev.preventDefault()
    setSaving(true)
    setError(null)
    try {
      onPaid(await payExpenses(showId, expenses.map((e) => e.id), date, method))
      toast.success(expenses.length === 1 ? "Pago anotado." : `${expenses.length} pagos anotados.`)
    } catch (e) {
      setError(errorMessage(e, "No se pudieron anotar los pagos."))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-5 text-black">
      <p className="text-sm">
        Haz los pagos desde tu banco con estos datos y márcalos aquí después. Gresk todavía no mueve el dinero.
      </p>
      <div className={`px-4 ${EDITORIAL_CARD}`}>
        {expenses.map((e) => (
          <div key={e.id} className="border-b border-black/15 py-3 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <strong>{e.beneficiary}</strong>
              <strong className="whitespace-nowrap tabular-nums">{money(e.nextPayment?.amount ?? 0)}</strong>
            </div>
            <p className="text-black/65">{e.nextPayment?.label}</p>
            <p className="mt-1 break-words tabular-nums">{e.iban ? formatIban(e.iban) : "Sin IBAN"}</p>
            <div className="mt-1 flex gap-5">
              {e.iban && <button type="button" className={TEXT_BTN} onClick={() => copy(e.iban!, "IBAN")}>Copiar IBAN</button>}
              <button type="button" className={TEXT_BTN} onClick={() => copy((e.nextPayment?.amount ?? 0).toFixed(2).replace(".", ","), "Importe")}>Copiar importe</button>
            </div>
          </div>
        ))}
        <div className="flex items-baseline justify-between py-3">
          <span>Total</span>
          <strong className="text-2xl font-extrabold tabular-nums">{money(total)}</strong>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Forma de pago">
          <select value={method} onChange={(e) => setMethod(e.target.value)} className={FIELD}>
            {METHODS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="Pagado el">
          <input type="date" required max={localToday()} value={date} onChange={(e) => setDate(e.target.value)} className={FIELD} />
        </Field>
      </div>

      {withoutIban.length > 0 && (
        <p className="border border-[#FF3B00] bg-white p-3 text-sm">
          Falta el IBAN de {withoutIban.map((e) => e.beneficiary).join(", ")}. Añádelo en su ficha o elige otra forma de pago.
        </p>
      )}
      {error && <p role="alert" className="border border-[#FF3B00] bg-white p-3 text-sm font-semibold">{error}</p>}

      <button type="submit" disabled={saving || withoutIban.length > 0} className={`w-full ${EDITORIAL_BTN_INVERSE}`}>
        {saving ? "Guardando…" : expenses.length === 1 ? "Marcar como pagado" : `Marcar ${expenses.length} como pagados`}
      </button>
    </form>
  )
}
