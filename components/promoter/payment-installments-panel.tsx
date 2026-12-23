"use client"

import {
  editorialStatusBadge,
} from "@/components/ui/editorial"
import { useEffect, useState } from "react"
import { Plus, Loader2, AlertCircle, X, Check, Ban } from "lucide-react"
import {
  getContractInstallments,
  createDeposit,
  payInstallment,
  cancelInstallment,
  type PaymentInstallmentResponse,
  type InstallmentPurpose,
  type InstallmentStatus,
  type WithholdingKind,
} from "@/lib/api/finance"
import { toDateInput } from "@/lib/utils/date-input"
import { eur } from "@/lib/promoter/expenses"
import { errorMessage, toast } from "@/lib/toast"
import { WithholdingCalculator } from "./withholding-calculator"

function formatDate(iso: string | null) {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
}

function isOverdue(installment: PaymentInstallmentResponse): boolean {
  return installment.status === "PENDING" && new Date(installment.dueDate) < new Date()
}

const STATUS_LABEL: Record<InstallmentStatus, string> = {
  PENDING: "Pendiente",
  PAID: "Pagado",
  CANCELLED: "Cancelado",
}

const PURPOSE_LABEL: Record<InstallmentPurpose, string> = {
  DEPOSIT: "Anticipo",
  BALANCE: "Saldo",
}

const today = toDateInput(new Date())

interface PaymentInstallmentsPanelProps {
  contractId: string
}

export function PaymentInstallmentsPanel({ contractId }: PaymentInstallmentsPanelProps) {
  const [installments, setInstallments] = useState<PaymentInstallmentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showDepositForm, setShowDepositForm] = useState(false)
  const [payingId, setPayingId] = useState<string | null>(null)
  const [actionId, setActionId] = useState<string | null>(null)

  useEffect(() => {
    load()
  }, [contractId])

  async function load() {
    try {
      setLoading(true)
      const data = await getContractInstallments(contractId)
      setInstallments(data)
    } catch {
      setError("No se pudo cargar el calendario de pagos")
    } finally {
      setLoading(false)
    }
  }

  async function handleCancel(id: string) {
    try {
      setActionId(id)
      await cancelInstallment(id)
      setInstallments((prev) => prev.map((i) => (i.id === id ? { ...i, status: "CANCELLED" } : i)))
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo cancelar el plazo"))
    } finally {
      setActionId(null)
    }
  }

  const payingInstallment = installments.find((i) => i.id === payingId) ?? null

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-sans text-2xl font-black tracking-tight text-black">Calendario de pagos</h2>
        <button
          onClick={() => setShowDepositForm(true)}
          className="flex items-center gap-1.5 border border-black/30 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-black/70 hover:border-black hover:text-black"
        >
          <Plus className="h-3.5 w-3.5" /> Añadir depósito
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-black/60" />
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 bg-[#F4F1EA] p-4 font-mono text-xs uppercase tracking-widest text-black/60">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {!loading && !error && installments.length === 0 && (
        <p className="font-mono text-xs uppercase tracking-widest text-black/65">Sin plazos de pago todavía.</p>
      )}

      {!loading && !error && installments.length > 0 && (
        <div className="space-y-2">
          {installments.map((inst) => {
            const overdue = isOverdue(inst)
            return (
              <div key={inst.id} className={`flex flex-wrap items-center justify-between gap-3 p-4 border border-black bg-white`}>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`${
                      overdue ? editorialStatusBadge("error")
                      : inst.status === "PAID" ? editorialStatusBadge("success")
                      : inst.status === "CANCELLED" ? editorialStatusBadge("neutral")
                      : editorialStatusBadge("info")
                    }`}>
                      {overdue ? "Vencido" : STATUS_LABEL[inst.status]}
                    </span>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                      {PURPOSE_LABEL[inst.purpose]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-black">
                    {inst.description ?? "Plazo de pago"}
                  </p>
                  <p className="font-mono text-[11px] text-black/60">
                    Vence {formatDate(inst.dueDate)}
                    {inst.paidDate && ` · Pagado ${formatDate(inst.paidDate)}`}
                    {inst.withholding && inst.withholding.withheldAmount > 0 &&
                      ` · Retenido ${eur(inst.withholding.withheldAmount, inst.currency)}, cobra ${eur(inst.withholding.netAmount, inst.currency)}`}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <p className="font-sans text-lg font-black uppercase tracking-tight text-black">
                    {eur(inst.amount, inst.currency)}
                  </p>
                  {inst.status === "PENDING" && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPayingId(inst.id)}
                        className="flex items-center gap-1.5 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Pagar
                      </button>
                      <button
                        onClick={() => handleCancel(inst.id)}
                        disabled={actionId === inst.id}
                        title="Cancelar plazo"
                        className="border-2 border-black p-2 transition-colors hover:bg-black hover:text-white disabled:opacity-40"
                      >
                        {actionId === inst.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Ban className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showDepositForm && (
        <DepositModal
          contractId={contractId}
          onClose={() => setShowDepositForm(false)}
          onCreated={(created) => setInstallments((prev) => [...prev, created])}
        />
      )}

      {payingInstallment && (
        <PayInstallmentModal
          installment={payingInstallment}
          onClose={() => setPayingId(null)}
          onPaid={(updated) => {
            setInstallments((prev) => prev.map((i) => (i.id === updated.id ? updated : i)))
            setPayingId(null)
          }}
        />
      )}
    </section>
  )
}

// ── Añadir depósito ─────────────────────────────────────────────────────────────

function DepositModal({
  contractId,
  onClose,
  onCreated,
}: {
  contractId: string
  onClose: () => void
  onCreated: (installment: PaymentInstallmentResponse) => void
}) {
  const [amount, setAmount] = useState("")
  const [dueDate, setDueDate] = useState(today)
  const [description, setDescription] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isValid = amount.trim() !== "" && description.trim() !== ""

  async function handleSubmit() {
    if (!isValid) return
    try {
      setSaving(true)
      setError(null)
      const created = await createDeposit({
        linkedContractId: contractId,
        amount: Number(amount),
        dueDate,
        description: description.trim(),
      })
      onCreated(created)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al registrar el depósito")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="relative w-full max-w-sm border-2 border-black bg-white">
        <div className="flex items-start justify-between border-b-2 border-black p-6 pb-4">
          <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">Nuevo depósito</h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center border-2 border-black transition-colors hover:bg-black hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-4 p-6">
          {error && (
            <div className="flex items-center gap-2 bg-[#F4F1EA] p-3 text-sm text-black/70">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}
          <div>
            <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              Descripción
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. 50% al firmar"
              className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            />
          </div>
          <div>
            <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              Importe (€)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            />
          </div>
          <div>
            <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              Fecha de vencimiento
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            />
          </div>
          <button
            onClick={handleSubmit}
            disabled={!isValid || saving}
            className="flex w-full items-center justify-center gap-2 border-2 border-black bg-black px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Registrar depósito
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Pagar plazo ───────────────────────────────────────────────────────────────

function PayInstallmentModal({
  installment,
  onClose,
  onPaid,
}: {
  installment: PaymentInstallmentResponse
  onClose: () => void
  onPaid: (installment: PaymentInstallmentResponse) => void
}) {
  const [paidDate, setPaidDate] = useState(today)
  const [paymentMethod, setPaymentMethod] = useState("")
  const [withholdingKind, setWithholdingKind] = useState<WithholdingKind>("NONE")
  const [ratePercentage, setRatePercentage] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isValid = paymentMethod.trim() !== ""

  async function handleSubmit() {
    if (!isValid) return
    try {
      setSaving(true)
      setError(null)
      const updated = await payInstallment(installment.id, {
        paidDate,
        paymentMethod: paymentMethod.trim(),
        withholdingKind: withholdingKind !== "NONE" ? withholdingKind : undefined,
        withholdingRatePercentage: withholdingKind !== "NONE" && ratePercentage.trim() !== ""
          ? Number(ratePercentage)
          : undefined,
      })
      onPaid(updated)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al registrar el pago")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="relative flex max-h-[85vh] w-full max-w-sm flex-col border-2 border-black bg-white">
        <div className="flex items-start justify-between border-b-2 border-black p-6 pb-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
              {eur(installment.amount, installment.currency)}
            </p>
            <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">Registrar pago</h2>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center border-2 border-black transition-colors hover:bg-black hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {error && (
            <div className="flex items-center gap-2 bg-[#F4F1EA] p-3 text-sm text-black/70">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}
          <div>
            <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              Fecha de pago
            </label>
            <input
              type="date"
              value={paidDate}
              max={today}
              onChange={(e) => setPaidDate(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            />
          </div>
          <div>
            <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              Método de pago
            </label>
            <input
              type="text"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              placeholder="Transferencia, efectivo…"
              className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            />
          </div>

          <WithholdingCalculator
            taxBaseAmount={installment.amount}
            withholdingKind={withholdingKind}
            onWithholdingKindChange={setWithholdingKind}
            ratePercentage={ratePercentage}
            onRatePercentageChange={setRatePercentage}
          />

          <button
            onClick={handleSubmit}
            disabled={!isValid || saving}
            className="flex w-full items-center justify-center gap-2 border-2 border-black bg-black px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirmar pago
          </button>
        </div>
      </div>
    </div>
  )
}
