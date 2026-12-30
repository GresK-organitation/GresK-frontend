"use client"

import { useState } from "react"
import { closeProduction } from "@/lib/api/expense"
import type { ExpenseRegister } from "@/lib/api/types/expense"
import { amountText, eur, parseAmount } from "@/lib/promoter/expenses"
import { errorMessage, toast } from "@/lib/toast"
import { EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, EmptyBlock } from "@/components/ui/editorial"
import { TicketVatSelect } from "@/components/promoter/finance/ticket-vat-select"
import { SalesInvoices } from "@/components/promoter/sales-invoices"
import { AmountRow, Field, FIELD, TEXT_BTN } from "./parts"

/** Cierre de la producción: ingresos menos gastos, qué falta para cerrar y las facturas que emite la promotora. */
export function ClosingPanel({
  showId,
  register,
  onOpenExpense,
  onClosed,
  onReload,
}: {
  showId: string
  register: ExpenseRegister
  onOpenExpense: (id: string) => void
  onClosed: (register: ExpenseRegister) => void
  /** Ha cambiado algo que mueve los ingresos. */
  onReload: () => void
}) {
  const { production: p, totals, closingBlockers } = register
  const closing = p.closing
  const [attendance, setAttendance] = useState(String(p.ticketsUsed || p.ticketsSold))
  /** Lo que escribe la promotora; mientras no toque nada, la taquilla sin IVA y lo facturado aparte. */
  const [typedRevenue, setRevenue] = useState<string | null>(null)
  const revenue = typedRevenue ?? amountText(Math.round((p.netBoxOffice + p.invoicedIncome) * 100) / 100)
  const [saving, setSaving] = useState(false)
  const money = (n: number) => eur(n, p.currency)

  if (p.status === "CANCELADO" && !closing) {
    return <EmptyBlock title="Producción cancelada" description="No hay nada que cerrar. Si quedaron pagos, están en Gastos." />
  }

  const revenueValue = parseAmount(revenue)
  const attendanceValue = /^\d+$/.test(attendance.trim()) ? Number(attendance) : NaN
  const income = closing ? closing.revenue : revenueValue ?? 0
  const net = closing ? closing.net : income - totals.actual - totals.estimated
  const invalid = Number.isNaN(revenueValue) || revenueValue === null || Number.isNaN(attendanceValue)

  const sold = `${p.ticketsSold.toLocaleString("es-ES")} entradas: ${money(p.grossBoxOffice)}, que sin IVA son ${money(p.netBoxOffice)}.`
  const invoiced = `Facturas emitidas: ${money(p.invoicedIncome)}.`
  const incomeHint = [
    p.ticketsSold > 0 ? sold : "No hay entradas vendidas en Gresk.",
    p.invoicedIncome !== 0 && invoiced,
    "Suma lo que hayas cobrado aparte.",
  ].filter(Boolean).join(" ")

  async function close() {
    if (invalid || revenueValue === null) return
    if (!window.confirm("¿Cerrar la producción? Los importes quedarán fijos y no se puede deshacer. Los pagos pendientes se podrán seguir anotando.")) return
    setSaving(true)
    try {
      onClosed(await closeProduction(showId, attendanceValue, revenueValue))
      toast.success("Producción cerrada.")
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-black">Cierre de la producción</h2>
        <p className="mb-4 mt-1 text-sm text-black/70">
          {closing
            ? `Cerrada el ${new Date(closing.closedAt).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}.`
            : "Las cifras salen de las entradas vendidas, de tus facturas emitidas y de tus gastos. Todo sin IVA."}
        </p>
        <div className="grid items-start gap-5 md:grid-cols-2">
          <section className={`p-5 ${EDITORIAL_CARD}`}>
            <h3 className="mb-2 text-lg! font-bold text-black">Resultado</h3>
            <AmountRow label={closing ? `Ingresos · ${closing.attendance.toLocaleString("es-ES")} asistentes` : "Ingresos, sin IVA"} value={Number.isNaN(income) ? "—" : money(income)} />
            <AmountRow label={closing ? "Gastos, sin IVA" : "Gastos con factura, sin IVA"} value={money(closing ? closing.costs : totals.actual)} />
            {!closing && totals.estimated > 0 && <AmountRow label="Gastos sin factura, según lo previsto" value={money(totals.estimated)} />}
            <div className="flex items-baseline justify-between gap-3 border-t-2 border-black pt-3.5 text-black">
              <span className="font-bold">{net < 0 ? "Pierdes" : "Ganas"}{!closing && totals.estimated > 0 ? ", aproximadamente" : ""}</span>
              <strong className="text-2xl font-extrabold tracking-tight tabular-nums">{Number.isNaN(net) ? "—" : money(Math.abs(net))}</strong>
            </div>
          </section>

          {closing ? (
            <section className={`p-5 text-sm text-black ${EDITORIAL_CARD}`}>
              <h3 className="mb-2 text-lg! font-bold">{totals.pending > 0 ? "Queda por pagar" : "Todo pagado"}</h3>
              <p>{totals.pending > 0 ? `${money(totals.pending)}, con impuestos. Anótalo en Gastos según lo vayas pagando.` : "No queda ningún pago pendiente en esta producción."}</p>
            </section>
          ) : (
            <section className={`p-5 ${EDITORIAL_CARD}`}>
              <h3 className="mb-3 text-lg! font-bold text-black">Antes de cerrar</h3>
              {closingBlockers.length > 0 ? (
                <ul className="mb-4 divide-y divide-black/15 text-sm text-black">
                  {closingBlockers.map((b) => (
                    <li key={b.message + (b.expenseId ?? "")} className="flex items-baseline justify-between gap-3 py-2.5">
                      <span>{b.message}</span>
                      {b.expenseId && <button type="button" onClick={() => onOpenExpense(b.expenseId!)} className={`${TEXT_BTN} shrink-0`}>Resolver</button>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mb-4 text-sm text-black/80">
                  {register.expenses.length === 0 ? "No has apuntado ningún gasto. ¿Seguro que no falta nada?" : "Todas las facturas están revisadas."}
                </p>
              )}
              <div className="space-y-3">
                <Field label="Asistentes" hint={p.ticketsUsed > 0 ? "Entradas escaneadas en la puerta." : p.ticketsSold > 0 ? "Entradas vendidas: no hay escaneos en la puerta." : undefined}>
                  <input inputMode="numeric" value={attendance} onChange={(e) => setAttendance(e.target.value)} className={FIELD} />
                </Field>
                <Field label="Ingresos, sin IVA" hint={incomeHint}>
                  <input inputMode="decimal" value={revenue} onChange={(e) => setRevenue(e.target.value)} className={FIELD} />
                </Field>
                {p.eventId && p.ticketsSold > 0 && <TicketVatSelect eventId={p.eventId} rate={p.ticketVatRate} onChanged={onReload} />}
              </div>
              <button type="button" onClick={close} disabled={saving || invalid || closingBlockers.length > 0} className={`mt-4 w-full ${EDITORIAL_BTN_INVERSE}`}>
                {saving ? "Cerrando…" : "Cerrar producción"}
              </button>
              <p className="mt-2 text-sm text-black/65">Puedes cerrar con pagos pendientes: seguirán en Gastos y en Finanzas.</p>
            </section>
          )}
        </div>
      </div>

      {p.eventId && <SalesInvoices eventId={p.eventId} onChanged={onReload} />}
    </div>
  )
}
