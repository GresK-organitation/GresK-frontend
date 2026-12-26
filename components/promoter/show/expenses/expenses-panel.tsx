"use client"

import { useState } from "react"
import { importSimulatorCosts } from "@/lib/api/expense"
import type { Expense, ExpenseRegister } from "@/lib/api/types/expense"
import {
  categoryLabel, day, eur, expenseAlerts, expenseStatus, isPayable, percent, type ExpenseAlert, type ExpenseFilter,
} from "@/lib/promoter/expenses"
import { errorMessage, toast } from "@/lib/toast"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD } from "@/components/ui/editorial"
import { AlertLinks, Drawer, TEXT_BTN } from "./parts"
import { ExpenseDetail } from "./expense-detail"
import { ExpenseForm } from "./expense-form"
import { PayForm } from "./pay-form"

const FILTERS: { id: ExpenseFilter; label: string; test: (e: Expense) => boolean }[] = [
  { id: "todos", label: "Todos", test: () => true },
  { id: "pagar", label: "Por pagar", test: (e) => e.pending > 0 },
  { id: "resolver", label: "Por resolver", test: (e) => e.status === "REVIEW" || e.status === "MISSING" },
  { id: "pagados", label: "Pagados", test: (e) => e.status === "PAID" },
]

type Open = { view: "detail" | "edit" | "pay"; id: string } | { view: "add" } | { view: "pay-many" } | null

/** Registro de gastos de la producción: todo lo que cuesta, lo pagado y lo que falta. */
export function ExpensesPanel({
  showId,
  register,
  initial,
  canImport,
  onChange,
}: {
  showId: string
  register: ExpenseRegister
  /** Aviso pulsado en otra pestaña: abre ese gasto o aplica ese filtro. */
  initial?: ExpenseAlert
  /** Hay costes en el simulador que se pueden copiar. */
  canImport: boolean
  onChange: (register: ExpenseRegister) => void
}) {
  const { totals, expenses, production } = register
  const closed = production.closing !== null
  const [filter, setFilter] = useState<ExpenseFilter>(initial?.filter ?? "todos")
  const [selected, setSelected] = useState<string[]>([])
  const [open, setOpen] = useState<Open>(initial?.expenseId ? { view: "detail", id: initial.expenseId } : null)
  const [importing, setImporting] = useState(false)

  const money = (n: number) => eur(n, production.currency)
  const alerts = expenseAlerts(register)
  const rows = expenses.filter(FILTERS.find((f) => f.id === filter)!.test)
  // Solo cuenta lo que sigue siendo pagable: tras un cambio, un gasto elegido puede dejar de serlo.
  const chosen = expenses.filter((e) => selected.includes(e.id) && isPayable(e))
  const current = open && "id" in open ? expenses.find((e) => e.id === open.id) ?? null : null
  const close = () => setOpen(null)

  function openAlert(a: ExpenseAlert) {
    if (a.expenseId) setOpen({ view: "detail", id: a.expenseId })
    if (a.filter) setFilter(a.filter)
  }

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  async function importCosts() {
    setImporting(true)
    try {
      onChange(await importSimulatorCosts(showId))
      toast.success("Costes copiados como gastos previstos.")
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setImporting(false)
    }
  }

  const tiles = [
    { label: "Previsto, sin IVA", value: money(totals.budget), hint: "Tu presupuesto" },
    {
      label: "Coste real, sin IVA", value: money(totals.actual),
      hint: totals.estimated > 0 ? `Faltan por llegar unos ${money(totals.estimated)}` : "Todas las facturas han llegado",
    },
    { label: "Pagado, con impuestos", value: money(totals.paid), hint: "Incluye anticipos de artistas" },
    {
      label: "Por pagar, con impuestos", value: money(totals.pending),
      hint: totals.unpaid === 1 ? "1 gasto" : `${totals.unpaid} gastos`, dark: true,
    },
  ]

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-black">Gastos</h2>
          <p className="mt-1 text-sm text-black/70">
            {closed ? "Producción cerrada: los importes ya no cambian, pero puedes seguir pagando." : "Todo lo que cuesta esta producción, lo pagado y lo que falta."}
          </p>
        </div>
        {!closed && <button type="button" onClick={() => setOpen({ view: "add" })} className={EDITORIAL_BTN_INVERSE}>Añadir gasto</button>}
      </div>

      {expenses.length === 0 ? (
        <div className={`px-6 py-12 text-center ${EDITORIAL_CARD}`}>
          <p className="text-lg font-bold text-black">Todavía no hay gastos</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-black/70">
            Apunta lo que esperas gastar aunque no tengas la factura. El caché de los artistas aparece solo al crear su contrato.
          </p>
          {canImport && !closed && (
            <button type="button" onClick={importCosts} disabled={importing} className={`mt-5 ${EDITORIAL_BTN}`}>
              {importing ? "Copiando…" : "Copiar los costes del simulador"}
            </button>
          )}
        </div>
      ) : (
        <>
          <section aria-label="Resumen de gastos" className="mb-4 grid grid-cols-2 gap-px border border-black bg-black lg:grid-cols-4">
            {tiles.map((t) => (
              <div key={t.label} className={`p-3.5 ${t.dark ? "bg-black text-white" : "bg-white text-black"}`}>
                <p className={`text-sm ${t.dark ? "text-white/75" : "text-black/70"}`}>{t.label}</p>
                <p className="whitespace-nowrap text-xl font-extrabold tracking-tight tabular-nums sm:text-2xl">{t.value}</p>
                <p className={`text-sm ${t.dark ? "text-white/75" : "text-black/70"}`}>{t.hint}</p>
              </div>
            ))}
          </section>

          {alerts.length > 0 && (
            <div className="mb-4 flex flex-wrap items-baseline gap-x-6 gap-y-1.5 border border-[#FF3B00] bg-white px-4 py-3">
              <strong className="text-sm text-black">Necesita tu atención</strong>
              <AlertLinks alerts={alerts} onOpen={openAlert} />
            </div>
          )}

          <div role="group" aria-label="Filtrar gastos" className="mb-3 flex flex-wrap gap-2">
            {FILTERS.map((f) => {
              const on = f.id === filter
              return (
                <button key={f.id} type="button" aria-pressed={on} onClick={() => setFilter(f.id)}
                  className={`min-h-10 border border-black px-3.5 text-sm font-semibold ${on ? "bg-black text-white" : "bg-white text-black hover:bg-black hover:text-white"}`}>
                  {f.label} · {expenses.filter(f.test).length}
                </button>
              )
            })}
          </div>

          {rows.length === 0 ? (
            <p className={`p-7 text-center text-sm text-black/70 ${EDITORIAL_CARD}`}>No queda nada aquí.</p>
          ) : (
            <>
              <div className={`hidden overflow-x-auto md:block ${EDITORIAL_CARD}`}>
                <table className="w-full min-w-[780px] text-left text-sm text-black">
                  <thead>
                    <tr className="border-b-2 border-black align-bottom">
                      <th scope="col" className="w-10 py-3 pl-3"><span className="sr-only">Elegir</span></th>
                      <th scope="col" className="px-3 py-3">Gasto</th>
                      <th scope="col" className="px-3 py-3 text-right">Previsto</th>
                      <th scope="col" className="px-3 py-3 text-right">Real</th>
                      <th scope="col" className="whitespace-nowrap px-3 py-3 text-right">Por pagar</th>
                      <th scope="col" className="px-3 py-3">Vence</th>
                      <th scope="col" className="px-3 py-3">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/15">
                    {rows.map((e) => {
                      const status = expenseStatus(e)
                      return (
                        <tr key={e.id} className="align-top">
                          <td className="py-3 pl-3"><Pick expense={e} checked={selected.includes(e.id)} onToggle={toggle} /></td>
                          <th scope="row" className="px-3 py-3 font-normal">
                            <button type="button" onClick={() => setOpen({ view: "detail", id: e.id })}
                              className="text-left text-[15px] font-bold underline decoration-black/35 underline-offset-4 hover:decoration-black">
                              {e.beneficiary}
                            </button>
                            <span className="block text-black/70">{subtitle(e)}</span>
                          </th>
                          <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-black/70">{e.budget != null ? money(e.budget) : "—"}</td>
                          <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                            <span className="font-semibold">{e.actual != null ? money(e.actual) : "—"}</span>
                            <Deviation expense={e} />
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-right font-bold tabular-nums">{e.pending > 0 ? money(e.pending) : "—"}</td>
                          <td className="px-3 py-3"><Due expense={e} /></td>
                          <td className="px-3 py-3"><span className={status.className}>{status.label}</span></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <ul className={`divide-y divide-black/15 md:hidden ${EDITORIAL_CARD}`}>
                {rows.map((e) => {
                  const status = expenseStatus(e)
                  return (
                    <li key={e.id} className="flex gap-3 p-3.5">
                      <Pick expense={e} checked={selected.includes(e.id)} onToggle={toggle} />
                      <button type="button" onClick={() => setOpen({ view: "detail", id: e.id })} className="min-w-0 flex-1 text-left text-sm text-black">
                        <span className="flex justify-between gap-3 text-base font-bold">
                          <span className="min-w-0 break-words">{e.beneficiary}</span>
                          <span className="whitespace-nowrap tabular-nums">{e.actual != null ? money(e.pending > 0 ? e.pending : e.total) : "—"}</span>
                        </span>
                        <span className="mb-2 block text-black/70">{subtitle(e)}</span>
                        <span className="flex items-center justify-between gap-3">
                          <span className={status.className}>{status.label}</span>
                          <Due expense={e} />
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
              <p className="mt-2.5 text-sm text-black/70">Solo se pueden elegir para pagar los gastos aprobados. Toca uno para ver su factura, sus pagos y qué le falta.</p>
            </>
          )}
        </>
      )}

      {chosen.length > 0 && !open && (
        <div className="sticky bottom-4 z-40 mt-4 flex flex-wrap items-center justify-end gap-x-5 gap-y-2 border border-white bg-black px-5 py-3 text-white">
          <span className="mr-auto text-sm">
            <strong className="text-lg tabular-nums">{money(chosen.reduce((n, e) => n + (e.nextPayment?.amount ?? 0), 0))}</strong>{" "}
            en {chosen.length === 1 ? "1 pago" : `${chosen.length} pagos`}
          </span>
          <button type="button" onClick={() => setSelected([])} className={`${TEXT_BTN} text-white! hover:text-white/75!`}>Quitar selección</button>
          <button type="button" onClick={() => setOpen({ view: "pay-many" })} className={EDITORIAL_BTN}>Preparar pago</button>
        </div>
      )}

      {open?.view === "add" && (
        <Drawer title="Añadir gasto" onClose={close}>
          <ExpenseForm showId={showId} expense={null} closed={closed} onSaved={(r, id) => { onChange(r); setOpen({ view: "detail", id }) }} />
        </Drawer>
      )}
      {open?.view === "pay-many" && chosen.length > 0 && (
        <Drawer title="Preparar pago" onClose={close}>
          <PayForm showId={showId} expenses={chosen} currency={production.currency} onPaid={(r) => { onChange(r); setSelected([]); close() }} />
        </Drawer>
      )}
      {current && open?.view === "detail" && (
        <Drawer title={current.beneficiary} onClose={close}>
          <ExpenseDetail
            key={current.id}
            showId={showId}
            expense={current}
            currency={production.currency}
            closed={closed}
            onChange={onChange}
            onEdit={() => setOpen({ view: "edit", id: current.id })}
            onPay={() => setOpen({ view: "pay", id: current.id })}
            onDeleted={close}
          />
        </Drawer>
      )}
      {current && open?.view === "edit" && (
        <Drawer title={current.beneficiary} onClose={close}>
          <ExpenseForm
            showId={showId}
            expense={current}
            closed={closed}
            onSaved={(r, id) => { onChange(r); setOpen({ view: "detail", id }) }}
            onCancel={() => setOpen({ view: "detail", id: current.id })}
          />
        </Drawer>
      )}
      {current && open?.view === "pay" && isPayable(current) && (
        <Drawer title="Preparar pago" onClose={close}>
          <PayForm showId={showId} expenses={[current]} currency={production.currency} onPaid={(r) => { onChange(r); setOpen({ view: "detail", id: current.id }) }} />
        </Drawer>
      )}
    </div>
  )
}

const subtitle = (e: Expense) => (e.concept && e.concept !== e.beneficiary ? e.concept : categoryLabel(e.category))

function Pick({ expense, checked, onToggle }: { expense: Expense; checked: boolean; onToggle: (id: string) => void }) {
  const enabled = isPayable(expense)
  return (
    <input
      type="checkbox"
      aria-label={`Elegir ${expense.beneficiary} para pagar`}
      checked={checked && enabled}
      disabled={!enabled}
      onChange={() => onToggle(expense.id)}
      className="mt-0.5 h-5 w-5 shrink-0 accent-black disabled:opacity-40"
    />
  )
}

function Deviation({ expense: e }: { expense: Expense }) {
  if (e.actual == null || !e.budget) return null
  const pct = Math.round(((e.actual - e.budget) / e.budget) * 100)
  if (pct === 0) return null
  return (
    <span className={`block ${pct > 10 ? "font-bold text-black" : "text-black/65"}`}>
      {pct > 0 ? "+" : "−"}{percent(Math.abs(pct))}
    </span>
  )
}

function Due({ expense: e }: { expense: Expense }) {
  if (!e.dueDate || e.status === "PAID") return <span className="text-black/55">—</span>
  return <span className={e.overdue ? "font-bold" : "whitespace-nowrap text-black/80"}>{e.overdue ? `Venció ${day(e.dueDate)}` : day(e.dueDate)}</span>
}
