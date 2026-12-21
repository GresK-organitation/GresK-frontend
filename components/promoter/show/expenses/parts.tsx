"use client"

import type { ExpenseAlert } from "@/lib/promoter/expenses"
import { EDITORIAL_BTN } from "@/components/ui/editorial"

export const FIELD =
  "min-h-11 w-full border border-black bg-white px-3 py-2 text-base text-black outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
export const TEXT_BTN = "text-left text-sm font-medium text-black underline underline-offset-4 hover:text-black/65 disabled:opacity-50"

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-black">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-black/65">{hint}</span>}
    </label>
  )
}

/** Panel lateral derecho; ocupa toda la pantalla en móvil. El foco y Esc los gestiona `ModalA11y`. */
export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="h-full w-full max-w-[480px] overflow-y-auto border-l-2 border-black bg-[#F4F1EA] p-5 outline-none">
        <div className="mb-5 flex items-start justify-between gap-3 border-b-2 border-black pb-3">
          <h2 className="min-w-0 break-words text-2xl font-extrabold leading-tight tracking-tight text-black">{title}</h2>
          <button type="button" onClick={onClose} className={`${EDITORIAL_BTN} shrink-0`}>Cerrar</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function AmountRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 border-b border-black/15 py-2.5 text-sm last:border-b-0 ${strong ? "font-bold text-black" : "text-black/80"}`}>
      <span>{label}</span>
      <span className="whitespace-nowrap tabular-nums">{value}</span>
    </div>
  )
}

export function AlertLinks({ alerts, onOpen }: { alerts: ExpenseAlert[]; onOpen: (a: ExpenseAlert) => void }) {
  return alerts.map((a) => (
    <button key={a.text + (a.expenseId ?? "")} type="button" onClick={() => onOpen(a)} className={TEXT_BTN}>
      {a.text}
    </button>
  ))
}
