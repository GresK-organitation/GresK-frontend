"use client"

import type { ExpenseRegister } from "@/lib/api/types/expense"
import { eur, expenseAlerts, type ExpenseAlert } from "@/lib/promoter/expenses"
import { EDITORIAL_BTN_INVERSE, EDITORIAL_CARD } from "@/components/ui/editorial"
import { AlertLinks } from "./parts"

/** Gastos en el Resumen: cuánto falta por pagar y qué hay que resolver. Todo lleva a la pestaña Gastos. */
export function ExpensesSummary({ register, onOpen }: { register: ExpenseRegister; onOpen: (alert?: ExpenseAlert) => void }) {
  const { totals, expenses, production } = register
  const all = totals.paid + totals.pending
  const alerts = expenseAlerts(register)
  const money = (n: number) => eur(n, production.currency)

  return (
    <section className={`mb-6 p-5 md:p-6 ${EDITORIAL_CARD}`} aria-label="Gastos">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-black">Gastos</h2>
          {expenses.length === 0 ? (
            <p className="mt-1 text-sm text-black/70">Apunta lo que cuesta esta producción para saber qué debes y cuánto ganas.</p>
          ) : (
            <p className="mt-1 text-black">
              <strong className="whitespace-nowrap text-3xl font-extrabold tracking-tight">{money(totals.pending)}</strong> por pagar
            </p>
          )}
        </div>
        <button type="button" onClick={() => onOpen()} className={EDITORIAL_BTN_INVERSE}>
          {expenses.length === 0 ? "Añadir gastos" : "Ver gastos"}
        </button>
      </div>

      {all > 0 && (
        <>
          <div aria-hidden className="mb-2 mt-4 h-3.5 border border-black bg-white">
            <div className="h-full bg-black" style={{ width: `${(totals.paid / all) * 100}%` }} />
          </div>
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-black/80">
            <span>Pagado: {money(totals.paid)}</span>
            <span>Total con impuestos: {money(all)}</span>
          </div>
        </>
      )}

      {alerts.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-black/15 pt-4">
          <AlertLinks alerts={alerts} onOpen={onOpen} />
        </div>
      )}
    </section>
  )
}
