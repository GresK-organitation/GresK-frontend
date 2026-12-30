"use client"

import { useState } from "react"
import Link from "next/link"
import { approveExpense, deleteExpense, downloadExpenseDocument, reopenExpense, updateExpense } from "@/lib/api/expense"
import type { Expense, ExpenseRegister } from "@/lib/api/types/expense"
import { categoryLabel, day, draftOf, eur, expenseStatus, formatIban, isPayable, percent } from "@/lib/promoter/expenses"
import { errorMessage, toast } from "@/lib/toast"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD } from "@/components/ui/editorial"
import { AmountRow, FIELD, TEXT_BTN } from "./parts"

// El panel agranda los títulos de sección: aquí son etiquetas de una ficha estrecha.
const H3 = "mb-1.5 mt-6 text-base! font-bold text-black"

/** Ficha de un gasto: de dónde sale el importe, su factura, sus pagos y la siguiente acción. */
export function ExpenseDetail({
  showId,
  expense: e,
  currency,
  closed,
  onChange,
  onEdit,
  onPay,
  onDeleted,
}: {
  showId: string
  expense: Expense
  currency: string
  closed: boolean
  onChange: (register: ExpenseRegister) => void
  onEdit: () => void
  onPay: () => void
  onDeleted: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [iban, setIban] = useState(e.iban ? formatIban(e.iban) : "")
  const money = (n: number) => eur(n, currency)
  const status = expenseStatus(e)
  const settlement = e.contract?.settlement ?? null

  async function run(action: () => Promise<ExpenseRegister>, done: string) {
    setBusy(true)
    try {
      onChange(await action())
      toast.success(done)
      return true
    } catch (err) {
      toast.error(errorMessage(err))
      return false
    } finally {
      setBusy(false)
    }
  }

  const ibanChanged = iban.replace(/\s/g, "").toUpperCase() !== (e.iban ?? "")

  return (
    <div className="text-sm text-black">
      <p className="mb-3 text-base">{e.concept && e.concept !== e.beneficiary ? e.concept : categoryLabel(e.category)}</p>
      <span className={status.className}>{status.label}</span>
      {e.note && <p className="mt-4 whitespace-pre-line border border-black bg-white p-3">{e.note}</p>}

      <h3 className={H3}>De dónde sale el importe</h3>
      <div className={`px-4 ${EDITORIAL_CARD}`}>
        {settlement && settlement.netBoxOffice != null && settlement.dealType !== "FLAT_FEE" && (
          <AmountRow label="Taquilla neta" value={money(settlement.netBoxOffice)} />
        )}
        {settlement && !!settlement.percentageComponent && <AmountRow label="Su parte de la taquilla" value={money(settlement.percentageComponent)} />}
        {settlement && !!settlement.guaranteed && settlement.dealType !== "FLAT_FEE" && <AmountRow label="Garantizado" value={money(settlement.guaranteed)} />}
        {e.budget != null && (
          <AmountRow label={e.budgetPercentage != null ? `Previsto, ${percent(e.budgetPercentage)} de la taquilla` : "Previsto, sin IVA"} value={money(e.budget)} />
        )}
        {e.actual != null && (
          <>
            <AmountRow label="Importe sin IVA" value={money(e.actual)} strong />
            {e.vatRate != null && <AmountRow label={`IVA, ${percent(e.vatRate)}`} value={money(e.vatAmount)} />}
            {!!e.withholdingRate && <AmountRow label={`Retención, ${percent(e.withholdingRate)}`} value={money(-e.withholdingAmount)} />}
            <AmountRow label="Total a pagar" value={money(e.total)} strong />
            {e.paid > 0 && <AmountRow label="Ya pagado" value={money(e.paid)} />}
            {e.paid > 0 && e.pending > 0 && <AmountRow label="Queda por pagar" value={money(e.pending)} strong />}
          </>
        )}
      </div>
      {e.fromContract && e.vatRate == null && e.actual != null && e.pending > 0 && (
        <p className="mt-2 text-black/65">No has indicado el IVA de este caché. Si su factura lo lleva, añádelo en «Editar» antes de pagar.</p>
      )}

      {!!e.contract?.installments.length && (
        <>
          <h3 className={H3}>Pagos, sin impuestos</h3>
          <div className={`px-4 ${EDITORIAL_CARD}`}>
            {e.contract.installments.map((i) => (
              <AmountRow
                key={i.id}
                label={`${i.description || (i.purpose === "DEPOSIT" ? "Anticipo" : "Saldo")} · ${
                  i.status === "PAID" ? `pagado${i.paidDate ? ` el ${day(i.paidDate)}` : ""}` : `vence el ${day(i.dueDate)}`}`}
                value={money(i.amount)}
              />
            ))}
          </div>
        </>
      )}
      {!e.fromContract && e.status === "PAID" && (
        <p className="mt-3 text-black/80">
          Pagado{e.paidDate ? ` el ${day(e.paidDate)}` : ""}{e.paymentMethod ? ` · ${e.paymentMethod}` : ""}
        </p>
      )}
      {e.dueDate && e.pending > 0 && !e.fromContract && (
        <p className={`mt-3 ${e.overdue ? "font-bold" : "text-black/80"}`}>{e.overdue ? "Venció" : "Vence"} el {day(e.dueDate)}</p>
      )}

      <h3 className={H3}>{e.fromContract ? "Contrato" : "Factura"}</h3>
      <div className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${EDITORIAL_CARD}`}>
        <span className="min-w-0 break-all">
          {e.documentName ?? (e.fromContract ? `${e.contract?.reference}, sin PDF firmado` : "Sin documento adjunto")}
          {e.invoiceNumber && <span className="block text-black/65">Nº {e.invoiceNumber}</span>}
        </span>
        <span className="flex gap-4">
          {e.documentName && (
            <button type="button" className={TEXT_BTN} onClick={() => downloadExpenseDocument(showId, e.id).catch((err) => toast.error(errorMessage(err)))}>
              Descargar
            </button>
          )}
          {e.contract && <Link href={`/promoter/contracts/${e.contract.contractId}`} className={TEXT_BTN}>Ver contrato</Link>}
        </span>
      </div>

      {e.status !== "PAID" && e.actual != null && (
        <form
          onSubmit={(ev) => {
            ev.preventDefault()
            run(() => updateExpense(showId, e.id, { ...draftOf(e), iban }), "IBAN guardado.")
          }}
        >
          <label htmlFor="expense-iban" className={`block ${H3}`}>IBAN del beneficiario</label>
          <div className="flex gap-2">
            <input id="expense-iban" value={iban} autoComplete="off" onChange={(ev) => setIban(ev.target.value)} placeholder="ES00 0000 0000 0000 0000 0000" className={FIELD} />
            {ibanChanged && <button type="submit" disabled={busy} className={EDITORIAL_BTN}>Guardar</button>}
          </div>
        </form>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        {e.fromContract && e.status === "MISSING" && (
          <Link href={`/promoter/contracts/${e.id}`} className={EDITORIAL_BTN_INVERSE}>Ir al contrato</Link>
        )}
        {e.fromContract && e.status === "REVIEW" && settlement && (
          <Link href={`/promoter/finance/settlements/${settlement.id}`} className={EDITORIAL_BTN_INVERSE}>Revisar la liquidación</Link>
        )}
        {!e.fromContract && e.status === "MISSING" && (
          <button type="button" onClick={onEdit} className={EDITORIAL_BTN_INVERSE}>Añadir la factura</button>
        )}
        {!e.fromContract && e.status === "REVIEW" && (
          <button type="button" disabled={busy} onClick={() => run(() => approveExpense(showId, e.id), "Gasto aprobado.")} className={EDITORIAL_BTN_INVERSE}>
            Aprobar gasto
          </button>
        )}
        {isPayable(e) && <button type="button" onClick={onPay} className={EDITORIAL_BTN_INVERSE}>Preparar pago</button>}
        {(e.fromContract ? e.status !== "PAID" : e.status !== "MISSING") && (
          <button type="button" onClick={onEdit} className={EDITORIAL_BTN}>Editar</button>
        )}
      </div>

      {!e.fromContract && (
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
          {e.status === "PAID" && (
            <button type="button" disabled={busy} className={TEXT_BTN} onClick={() => run(() => reopenExpense(showId, e.id), "Pago deshecho.")}>
              Deshacer el pago
            </button>
          )}
          {e.status === "APPROVED" && !closed && (
            <button type="button" disabled={busy} className={TEXT_BTN} onClick={() => run(() => reopenExpense(showId, e.id), "El gasto vuelve a estar por revisar.")}>
              Volver a revisar
            </button>
          )}
          {e.status !== "PAID" && !closed && (
            <button
              type="button"
              disabled={busy}
              className={TEXT_BTN}
              onClick={async () => {
                if (!window.confirm(`¿Borrar el gasto de ${e.beneficiary}? No se puede deshacer.`)) return
                if (await run(() => deleteExpense(showId, e.id), "Gasto borrado.")) onDeleted()
              }}
            >
              Borrar gasto
            </button>
          )}
        </div>
      )}
    </div>
  )
}
