"use client"

/** Apartados editables de un contrato, usados por el alta y por la ficha. */
import { useState } from "react"
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import { EDITORIAL_BTN, EDITORIAL_CARD } from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import { ClauseTemplatePickerModal } from "@/components/promoter/clause-template-picker-modal"
import { TokenTextarea } from "./token-textarea"
import type {
  ContractClause,
  ContractParty,
  ContractType,
  PaymentTerm,
  WithholdingTaxType,
} from "@/lib/api/types/contract"
import {
  PAYMENT_PLANS,
  WITHHOLDING_LABEL,
  money,
  paymentTotal,
  suggestWithholding,
  toNumber,
  withheldAmount,
  type ContractForm,
} from "./form"

export const FIELD = "w-full border border-black bg-white px-3 py-2 text-sm text-black outline-none focus:bg-[#F4F1EA]"
const LINK = "text-sm font-semibold underline underline-offset-4"

export type Change = (patch: Partial<ContractForm>) => void

export function Section({ title, help, children }: { title: string; help?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={`space-y-4 p-5 ${EDITORIAL_CARD}`}>
      <p className="flex items-center gap-2 text-base font-black text-black">{title}{help}</p>
      {children}
    </section>
  )
}

export function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block text-sm font-semibold text-black ${className}`}>
      {label}
      <span className="mt-1 block font-normal">{children}</span>
    </label>
  )
}

const PARTY_FIELDS: { key: Exclude<keyof ContractParty, "taxResident">; label: string; placeholder?: string }[] = [
  { key: "name", label: "Nombre o razón social" },
  { key: "taxId", label: "NIF / CIF" },
  { key: "address", label: "Dirección" },
  { key: "email", label: "Email" },
  { key: "signatoryName", label: "Quién firma" },
  { key: "signatoryRole", label: "Cargo", placeholder: "Administración, mánager…" },
  { key: "country", label: "País (2 letras)", placeholder: "ES" },
]

export function PartyFields({ party, onChange }: { party: ContractParty; onChange: (p: ContractParty) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {PARTY_FIELDS.map((f) => (
        <Field key={f.key} label={f.label}>
          <input
            value={party[f.key] ?? ""}
            maxLength={f.key === "country" ? 2 : undefined}
            placeholder={f.placeholder}
            onChange={(e) => {
              const value = f.key === "country" ? e.target.value.toUpperCase() : e.target.value
              onChange({ ...party, [f.key]: value || null })
            }}
            className={FIELD}
          />
        </Field>
      ))}
      <label className="flex items-center gap-2 self-end py-2 text-sm text-black">
        <input type="checkbox" checked={party.taxResident ?? true}
          onChange={(e) => onChange({ ...party, taxResident: e.target.checked })} className="accent-black" />
        Residente fiscal en España
      </label>
    </div>
  )
}

export function PerformanceFields({ form, change }: { form: ContractForm; change: Change }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Recinto" className="sm:col-span-2">
        <input value={form.venue} onChange={(e) => change({ venue: e.target.value })} className={FIELD} />
      </Field>
      <Field label="Fecha">
        <input type="date" value={form.eventDate} onChange={(e) => change({ eventDate: e.target.value })} className={FIELD} />
      </Field>
      <Field label="Hora">
        <input type="time" value={form.showTime} onChange={(e) => change({ showTime: e.target.value })} className={FIELD} />
      </Field>
      <Field label="Duración (minutos)">
        <input type="number" min={1} value={form.duration} onChange={(e) => change({ duration: e.target.value })} className={FIELD} />
      </Field>
    </div>
  )
}

export function PaymentFields({ form, change, hideFee }: { form: ContractForm; change: Change; hideFee?: boolean }) {
  const fee = toNumber(form.feeAmount)
  const total = paymentTotal(form.paymentTerms)
  const set = (i: number, patch: Partial<PaymentTerm>) =>
    change({ paymentTerms: form.paymentTerms.map((t, x) => (x === i ? { ...t, ...patch } : t)) })

  return (
    <div className="space-y-4">
      {!hideFee && <div className="grid grid-cols-3 gap-3">
        <Field label="Caché" className="col-span-2">
          <input type="number" min={0} step="0.01" value={form.feeAmount} onChange={(e) => change({ feeAmount: e.target.value })} className={FIELD} />
        </Field>
        <Field label="Divisa">
          <select value={form.feeCurrency} onChange={(e) => change({ feeCurrency: e.target.value })} className={FIELD}>
            <option value="EUR">EUR</option><option value="USD">USD</option><option value="GBP">GBP</option>
          </select>
        </Field>
      </div>}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-black/70">Plan de pagos:</span>
        {PAYMENT_PLANS.map((plan) => (
          <button key={plan.label} type="button" className={`${EDITORIAL_BTN} px-3 py-1.5`}
            onClick={() => change({ paymentTerms: plan.terms.map(([percentage, description]) => ({ percentage, description, method: "Transferencia", paid: false })) })}>
            {plan.label}
          </button>
        ))}
      </div>

      {form.paymentTerms.map((term, i) => (
        <div key={i} className="grid grid-cols-[5rem_1fr_auto] items-center gap-2 sm:grid-cols-[5rem_1fr_10rem_7rem_auto]">
          <input aria-label="Porcentaje" type="number" min={0} max={100} value={term.percentage}
            onChange={(e) => set(i, { percentage: toNumber(e.target.value) ?? 0 })} className={FIELD} />
          <input aria-label="Concepto" placeholder="Concepto" value={term.description} onChange={(e) => set(i, { description: e.target.value })} className={FIELD} />
          <input aria-label="Método de pago" placeholder="Método" value={term.method} onChange={(e) => set(i, { method: e.target.value })} className={`${FIELD} hidden sm:block`} />
          <span className="hidden text-right text-sm text-black sm:block">
            {fee !== null ? money((fee * term.percentage) / 100, form.feeCurrency) : "—"}
          </span>
          <button type="button" aria-label="Quitar pago" onClick={() => change({ paymentTerms: form.paymentTerms.filter((_, x) => x !== i) })}
            className="text-black/60 hover:text-[#c42e00]">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" className={LINK}
          onClick={() => change({ paymentTerms: [...form.paymentTerms, { percentage: Math.max(0, 100 - total), description: "", method: "Transferencia", paid: false }] })}>
          + Añadir pago
        </button>
        {form.paymentTerms.length > 0 && (
          <span className={`text-sm font-semibold ${total === 100 ? "text-black" : "text-[#c42e00]"}`}>
            Suma {total} %{total === 100 ? "" : " · debe ser 100 %"}
          </span>
        )}
      </div>
    </div>
  )
}

export function WithholdingFields({ form, change }: { form: ContractForm; change: Change }) {
  const suggestion = suggestWithholding(form.partyB)
  const amount = withheldAmount(form)
  const fee = toNumber(form.feeAmount)
  const differs = suggestion && (suggestion.type !== form.withholdingType || suggestion.rate !== form.withholdingRate)

  return (
    <div className="space-y-3">
      {differs && (
        <div className="border border-black bg-[#F4F1EA] p-3 text-sm text-black">
          <p>
            Orientación para una contraparte <strong>{suggestion.why}</strong>:{" "}
            {WITHHOLDING_LABEL[suggestion.type]}{suggestion.rate && ` al ${suggestion.rate} %`}. Confírmalo con tu asesoría.
          </p>
          <button type="button" className={`mt-1 ${LINK}`}
            onClick={() => change({ withholdingType: suggestion.type, withholdingRate: suggestion.rate })}>
            Aplicar
          </button>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tipo">
          <select value={form.withholdingType} onChange={(e) => change({ withholdingType: e.target.value as WithholdingTaxType })} className={FIELD}>
            {(Object.keys(WITHHOLDING_LABEL) as WithholdingTaxType[]).map((t) => <option key={t} value={t}>{WITHHOLDING_LABEL[t]}</option>)}
          </select>
        </Field>
        {form.withholdingType !== "NONE" && (
          <>
            <Field label="Porcentaje (%)">
              <input type="number" min={0} max={100} step="0.01" value={form.withholdingRate} onChange={(e) => change({ withholdingRate: e.target.value })} className={FIELD} />
            </Field>
            <Field label="Motivo de exención (si lo hay)" className="sm:col-span-2">
              <input value={form.withholdingReason} onChange={(e) => change({ withholdingReason: e.target.value })} className={FIELD} />
            </Field>
          </>
        )}
      </div>
      {amount !== null && fee !== null && (
        <p className="text-sm text-black">
          Se retienen <strong>{money(amount, form.feeCurrency)}</strong> · a pagar {money(fee - amount, form.feeCurrency)}
        </p>
      )}
    </div>
  )
}

export function ClauseFields({ clauses, type, onChange }: { clauses: ContractClause[]; type: ContractType; onChange: (c: ContractClause[]) => void }) {
  const [picking, setPicking] = useState(false)
  const renumber = (list: ContractClause[]) => list.map((c, i) => ({ ...c, order: i + 1 }))
  const set = (i: number, patch: Partial<ContractClause>) => onChange(clauses.map((c, x) => (x === i ? { ...c, ...patch } : c)))
  const move = (i: number, by: number) => {
    const next = [...clauses]
    ;[next[i], next[i + by]] = [next[i + by], next[i]]
    onChange(renumber(next))
  }
  const ICON = "p-1 text-black/60 hover:text-black disabled:opacity-25"

  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2 text-base font-black text-black">
        Cláusulas <span className="text-sm font-normal text-black/65">{clauses.length}</span> <HelpTip term="clausula" />
      </p>
      {clauses.map((clause, i) => (
        <div key={i} className="space-y-2 border border-black/30 bg-white p-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-black text-black">{i + 1}.</span>
            <input aria-label={`Título de la cláusula ${i + 1}`} placeholder="Título" value={clause.title} onChange={(e) => set(i, { title: e.target.value })} className={FIELD} />
            <button type="button" aria-label="Subir cláusula" disabled={i === 0} onClick={() => move(i, -1)} className={ICON}><ArrowUp className="h-4 w-4" /></button>
            <button type="button" aria-label="Bajar cláusula" disabled={i === clauses.length - 1} onClick={() => move(i, 1)} className={ICON}><ArrowDown className="h-4 w-4" /></button>
            <button type="button" aria-label="Quitar cláusula" onClick={() => onChange(renumber(clauses.filter((_, x) => x !== i)))} className={ICON}><Trash2 className="h-4 w-4" /></button>
          </div>
          <TokenTextarea label={`Texto de la cláusula ${i + 1}`} value={clause.content} onChange={(content) => set(i, { content })} />
        </div>
      ))}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => setPicking(true)} className={EDITORIAL_BTN}>Añadir desde la biblioteca</button>
        <button type="button" onClick={() => onChange([...clauses, { order: clauses.length + 1, title: "", content: "" }])} className={EDITORIAL_BTN}>
          <Plus className="h-4 w-4" /> Cláusula en blanco
        </button>
      </div>
      {picking && (
        <ClauseTemplatePickerModal
          contractType={type}
          onClose={() => setPicking(false)}
          onInsert={(inserted) => {
            onChange(renumber([...clauses, ...inserted.map((t) => ({ order: 0, title: t.title, content: t.content }))]))
            setPicking(false)
          }}
        />
      )}
    </div>
  )
}

export function LegalFields({ form, change }: { form: ContractForm; change: Change }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Field label="Jurisdicción (juzgados)">
        <input value={form.jurisdiction} onChange={(e) => change({ jurisdiction: e.target.value })} className={FIELD} />
      </Field>
      <Field label="Ciudad de firma">
        <input value={form.contractCity} onChange={(e) => change({ contractCity: e.target.value })} className={FIELD} />
      </Field>
      <Field label="Fecha del contrato">
        <input type="date" value={form.contractDate} onChange={(e) => change({ contractDate: e.target.value })} className={FIELD} />
      </Field>
    </div>
  )
}
