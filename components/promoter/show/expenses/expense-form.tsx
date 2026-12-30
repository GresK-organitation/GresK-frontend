"use client"

import { useEffect, useState } from "react"
import { ApiError } from "@/lib/api/client"
import { createExpense, updateExpense, uploadExpenseDocument } from "@/lib/api/expense"
import type { Expense, ExpenseRegister } from "@/lib/api/types/expense"
import type { CostSubcategory } from "@/lib/api/types/finance"
import { getShowDocuments } from "@/lib/api/email"
import type { EmailAttachment } from "@/lib/api/types/email"
import { EXPENSE_CATEGORIES, amountText, parseAmount } from "@/lib/promoter/expenses"
import { errorMessage, toast } from "@/lib/toast"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD } from "@/components/ui/editorial"
import { Field, FIELD } from "./parts"

const VAT = ["21", "10", "4", "0"]

/** Alta y edición de un gasto. Del caché de un artista solo se editan IVA, retención, IBAN y nota. */
export function ExpenseForm({
  showId,
  expense,
  closed,
  onSaved,
  onCancel,
}: {
  showId: string
  /** null = gasto nuevo. */
  expense: Expense | null
  /** Producción cerrada: los importes ya no cambian. */
  closed: boolean
  onSaved: (register: ExpenseRegister, id: string) => void
  onCancel?: () => void
}) {
  const artist = !!expense?.fromContract
  const lockMoney = (closed && expense?.status !== "MISSING") || expense?.status === "PAID"
  const [category, setCategory] = useState<CostSubcategory>(expense?.category ?? "OTHER")
  const [beneficiary, setBeneficiary] = useState(expense?.beneficiary ?? "")
  const [concept, setConcept] = useState(expense?.concept ?? "")
  const [budget, setBudget] = useState(amountText(expense?.budgetPercentage ?? expense?.budget))
  const [budgetIsPercent, setBudgetIsPercent] = useState(expense?.budgetPercentage != null)
  const [actual, setActual] = useState(amountText(expense?.actual))
  // Al añadir la factura de un gasto previsto lo normal es un 21 %; en un caché no se supone nada.
  const [vat, setVat] = useState(expense?.vatRate != null ? String(expense.vatRate) : artist || expense?.actual != null ? "" : "21")
  const [withholding, setWithholding] = useState(amountText(expense?.withholdingRate))
  const [dueDate, setDueDate] = useState(expense?.dueDate ?? "")
  const [invoiceNumber, setInvoiceNumber] = useState(expense?.invoiceNumber ?? "")
  const [iban, setIban] = useState(expense?.iban ?? "")
  const [note, setNote] = useState(expense?.note ?? "")
  const [file, setFile] = useState<File | null>(null)
  const [attachment, setAttachment] = useState<EmailAttachment | null>(null)
  const [inbox, setInbox] = useState<EmailAttachment[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** Ya hay otra factura con ese número del mismo beneficiario: solo se guarda si lo confirma. */
  const [duplicate, setDuplicate] = useState(false)

  useEffect(() => {
    if (artist || expense?.documentName) return
    let cancelled = false
    // Ayuda opcional: si falla, la factura se puede subir igual desde el ordenador.
    getShowDocuments(showId)
      .then((docs) => !cancelled && setInbox(docs.filter((d) =>
        (d.kind === "FACTURA" || d.kind === "LIQUIDACION") && d.reviewStatus !== "BLOCKED" && d.reviewStatus !== "REJECTED")))
      .catch(() => {})
    return () => { cancelled = true }
  }, [showId, artist, expense?.documentName])

  async function save(ev: React.FormEvent) {
    ev.preventDefault()
    const budgetValue = parseAmount(budget)
    const actualValue = parseAmount(actual)
    const withholdingValue = parseAmount(withholding)
    if ([budgetValue, actualValue, withholdingValue].some((n) => Number.isNaN(n))) {
      setError("Revisa los importes: escribe solo números, por ejemplo 1.250,50.")
      return
    }
    setError(null)
    setSaving(true)
    const draft = {
      category,
      beneficiary,
      concept,
      budgetAmount: budgetIsPercent ? null : budgetValue,
      budgetPercentage: budgetIsPercent ? budgetValue : null,
      actualAmount: actualValue,
      vatRate: vat === "" ? null : Number(vat),
      withholdingRate: withholdingValue,
      dueDate: dueDate || null,
      invoiceNumber,
      iban,
      note,
      emailAttachmentId: attachment?.id ?? null,
      confirmDuplicate: duplicate,
    }
    try {
      let id: string
      let register: ExpenseRegister
      if (expense) {
        id = expense.id
        register = await updateExpense(showId, id, draft)
      } else {
        const created = await createExpense(showId, draft)
        id = created.id
        register = created.register
      }
      // El gasto ya está guardado: si la factura no sube, se conserva y se puede volver a intentar desde su ficha.
      let uploaded = true
      if (file) {
        await uploadExpenseDocument(showId, id, file).then((r) => { register = r }).catch((e) => {
          uploaded = false
          toast.error(`El gasto está guardado, pero sin la factura. ${errorMessage(e)}`)
        })
      }
      if (uploaded) toast.success("Gasto guardado.")
      onSaved(register, id)
    } catch (e) {
      setDuplicate(e instanceof ApiError && e.code === "DUPLICATE_EXPENSE_INVOICE")
      setError(errorMessage(e, "No se pudo guardar el gasto."))
      setSaving(false)
    }
  }

  const vatOptions = vat && !VAT.includes(vat) ? [vat, ...VAT] : VAT

  return (
    <form onSubmit={save} className="space-y-4">
      {inbox.length > 0 && (
        <fieldset>
          <legend className="mb-1 text-base font-bold text-black">En los emails de esta producción</legend>
          <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
            {inbox.map((d) => {
              const on = attachment?.id === d.id
              return (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                  <span className="min-w-0">
                    <span className="block break-all text-sm font-bold text-black">{d.filename}</span>
                    <span className="block text-sm text-black/65">{d.sender ?? "Remitente desconocido"}</span>
                  </span>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => { setAttachment(on ? null : d); setFile(null) }}
                    className={on ? EDITORIAL_BTN_INVERSE : EDITORIAL_BTN}
                  >
                    {on ? "Elegida" : "Usar esta"}
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="mt-1 text-sm text-black/65">Se adjunta la factura; el importe lo escribes tú.</p>
        </fieldset>
      )}

      {!artist && (
        <>
          <Field label="A quién se paga">
            <input required maxLength={255} value={beneficiary} onChange={(e) => { setBeneficiary(e.target.value); setDuplicate(false) }}
              placeholder="Proveedor, artista o comercio" className={FIELD} />
          </Field>
          <Field label="Tipo de gasto">
            <select value={category} onChange={(e) => setCategory(e.target.value as CostSubcategory)} className={FIELD}>
              {EXPENSE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </Field>
          <Field label="Concepto">
            <input maxLength={500} value={concept} onChange={(e) => setConcept(e.target.value)}
              placeholder="Por ejemplo, alquiler de backline" className={FIELD} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={budgetIsPercent ? "Previsto" : "Previsto, sin IVA"}>
              <input inputMode="decimal" value={budget} disabled={lockMoney} onChange={(e) => setBudget(e.target.value)} placeholder="0,00" className={`${FIELD} disabled:opacity-50`} />
            </Field>
            <Field label="Calculado en">
              <select value={budgetIsPercent ? "p" : "e"} disabled={lockMoney} onChange={(e) => setBudgetIsPercent(e.target.value === "p")} className={`${FIELD} disabled:opacity-50`}>
                <option value="e">Euros</option>
                <option value="p">{category === "TICKETING_COMMISSION" ? "% de la taquilla, con IVA" : "% de la taquilla, sin IVA"}</option>
              </select>
            </Field>
          </div>
          <Field label="Importe de la factura, sin IVA" hint="Déjalo vacío si todavía no ha llegado.">
            <input inputMode="decimal" value={actual} disabled={lockMoney} onChange={(e) => setActual(e.target.value)} placeholder="0,00" className={`${FIELD} disabled:opacity-50`} />
          </Field>
        </>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label="IVA">
          <select value={vat} disabled={lockMoney} onChange={(e) => setVat(e.target.value)} className={`${FIELD} disabled:opacity-50`}>
            <option value="">Sin indicar</option>
            {vatOptions.map((v) => <option key={v} value={v}>{v === "0" ? "Sin IVA" : `${amountText(Number(v))} %`}</option>)}
          </select>
        </Field>
        <Field label="Retención, %">
          <input inputMode="decimal" value={withholding} disabled={lockMoney} onChange={(e) => setWithholding(e.target.value)} placeholder="0" className={`${FIELD} disabled:opacity-50`} />
        </Field>
      </div>

      {!artist && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Vence el">
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={FIELD} />
          </Field>
          <Field label="Nº de factura">
            <input maxLength={100} value={invoiceNumber} onChange={(e) => { setInvoiceNumber(e.target.value); setDuplicate(false) }} className={FIELD} />
          </Field>
        </div>
      )}

      <Field label="IBAN del beneficiario" hint="Se recuerda para su próximo gasto.">
        <input value={iban} autoComplete="off" onChange={(e) => setIban(e.target.value)} placeholder="ES00 0000 0000 0000 0000 0000" className={FIELD} />
      </Field>

      {!artist && (
        <Field label={expense?.documentName ? "Cambiar la factura" : "Factura o foto del ticket"}>
          <input type="file" accept="image/*,.pdf" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setAttachment(null) }} className={FIELD} />
        </Field>
      )}

      <Field label="Nota">
        <textarea maxLength={500} rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={FIELD} />
      </Field>

      {error && <p role="alert" className="border border-[#FF3B00] bg-white p-3 text-sm font-semibold text-black">{error}</p>}

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={saving} className={EDITORIAL_BTN_INVERSE}>{saving ? "Guardando…" : duplicate ? "Es otra: guardar igualmente" : "Guardar gasto"}</button>
        {onCancel && <button type="button" onClick={onCancel} disabled={saving} className={EDITORIAL_BTN}>Cancelar</button>}
      </div>
    </form>
  )
}
