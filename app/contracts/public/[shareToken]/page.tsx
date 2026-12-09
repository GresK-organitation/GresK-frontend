"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import {
  Loader2,
  AlertCircle,
  Mic2,
  Users,
  Ticket,
  Star,
  FileSignature,
} from "lucide-react"
import {
  getPublicContract,
  type PublicContractResponse,
  type ContractStatus,
  type ContractType,
} from "@/lib/api/contracts"

// ── Helpers ───────────────────────────────────────────────────────────────────

const STATUS_LABEL: Record<ContractStatus, string> = {
  DRAFT: "Borrador", SENT: "Pendiente de firma", DELIVERED: "Pendiente de firma", SIGNED: "Firmado",
  ARCHIVED: "Archivado", CANCELLED: "Cancelado", VOIDED: "Anulado",
}

const STATUS_STYLE: Record<ContractStatus, string> = {
  DRAFT:     "border border-gray-200 text-gray-600",
  SENT:      "bg-blue-100 text-blue-700",
  DELIVERED: "bg-blue-100 text-blue-700",
  SIGNED:    "bg-green-100 text-green-700",
  ARCHIVED:  "bg-indigo-100 text-indigo-700",
  CANCELLED: "bg-red-100 text-red-700",
  VOIDED:    "bg-red-100 text-red-700",
}

const TYPE_LABEL: Record<ContractType, string> = {
  PERFORMANCE: "Actuación", REPRESENTATION: "Representación",
  TICKETING: "Ticketing", PRIVATE_FESTIVAL: "Festival privado",
}

const TYPE_ICON: Record<ContractType, React.ReactNode> = {
  PERFORMANCE:      <Mic2 className="h-4 w-4" />,
  REPRESENTATION:   <Users className="h-4 w-4" />,
  TICKETING:        <Ticket className="h-4 w-4" />,
  PRIVATE_FESTIVAL: <Star className="h-4 w-4" />,
}

function formatDate(iso: string | null) {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })
}

function formatCurrency(amount: number | null, currency: string | null) {
  if (amount == null) return "—"
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: currency ?? "EUR" }).format(amount)
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{label}</span>
      <span className="text-sm font-medium text-black">{value ?? "—"}</span>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PublicContractPage() {
  const { shareToken } = useParams<{ shareToken: string }>()

  const [contract, setContract] = useState<PublicContractResponse | null>(null)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState<string | null>(null)

  useEffect(() => {
    getPublicContract(shareToken)
      .then(setContract)
      .catch(() => setError("Este contrato no está disponible o el enlace ha caducado."))
      .finally(() => setLoading(false))
  }, [shareToken])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    )
  }

  if (error || !contract) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4">
        <AlertCircle className="mb-4 h-10 w-10 text-gray-300" />
        <p className="text-center text-sm text-gray-500">
          {error ?? "Contrato no disponible"}
        </p>
      </div>
    )
  }

  const showPerf = contract.type === "PERFORMANCE" || contract.type === "PRIVATE_FESTIVAL"

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <span className="text-xl font-black tracking-tighter text-black">GresK</span>
          <span className="rounded-full border border-gray-200 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-gray-500">
            Documento compartido
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 space-y-6">
        {contract.look.logoDataUrl && contract.look.logoPosition !== "NONE" && (
          // eslint-disable-next-line @next/next/no-img-element -- imagen incrustada (data URL)
          <img
            src={contract.look.logoDataUrl}
            alt=""
            className={`block max-w-full object-contain ${contract.look.logoPosition === "CENTER" ? "mx-auto" : contract.look.logoPosition === "RIGHT" ? "ml-auto" : ""}`}
            style={{ height: contract.look.logoSize === "SMALL" ? 32 : contract.look.logoSize === "LARGE" ? 80 : 52 }}
          />
        )}
        {(contract.look.title || contract.look.intro) && (
          <div className="space-y-2">
            {contract.look.title && <p className="text-center text-xl font-black" style={{ color: contract.look.accentColor }}>{contract.look.title}</p>}
            {contract.look.intro && <p className="whitespace-pre-wrap text-sm text-gray-700">{contract.look.intro}</p>}
          </div>
        )}
        {/* Contract header card */}
        <div className="rounded-3xl border border-gray-200 bg-white p-6">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${STATUS_STYLE[contract.status]}`}>
              {STATUS_LABEL[contract.status]}
            </span>
            <span className="flex items-center gap-1.5 rounded-full border border-gray-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">
              {TYPE_ICON[contract.type]}
              {TYPE_LABEL[contract.type]}
            </span>
          </div>

          <div className="flex items-start gap-4">
            <div className="rounded-2xl bg-gray-100 p-3">
              <FileSignature className="h-6 w-6 text-gray-500" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-black">{contract.referenceNumber}</h1>
              {contract.contractDate && (
                <p className="mt-1 text-sm text-gray-500">
                  Fecha del contrato: {formatDate(contract.contractDate)}
                </p>
              )}
              {contract.contractCity && (
                <p className="text-xs text-gray-400">{contract.contractCity}{contract.jurisdiction ? ` · Jurisdicción: ${contract.jurisdiction}` : ""}</p>
              )}
            </div>
          </div>
        </div>

        {/* Parties */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            { title: "Parte A — Promotora", party: contract.partyA },
            { title: "Parte B — Contraparte", party: contract.partyB },
          ].map(({ title, party }) => (
            <div key={title} className="rounded-3xl border border-gray-200 bg-white p-5 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">{title}</h2>
              {party ? (
                <div className="space-y-2">
                  <Row label="Nombre" value={party.name} />
                  {party.taxId && <Row label="NIF/CIF" value={party.taxId} />}
                  {party.address && <Row label="Dirección" value={party.address} />}
                  {party.signatoryName && (
                    <Row label="Firmante" value={`${party.signatoryName}${party.signatoryRole ? ` · ${party.signatoryRole}` : ""}`} />
                  )}
                  {party.email && <Row label="Email" value={party.email} />}
                </div>
              ) : (
                <p className="text-sm italic text-gray-300">Sin datos</p>
              )}
            </div>
          ))}
        </div>

        {/* Performance details */}
        {showPerf && contract.performanceDetails && (
          <div className="rounded-3xl border border-gray-200 bg-white p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Detalles de la actuación</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Row label="Recinto" value={contract.performanceDetails.venue} />
              <Row label="Fecha" value={formatDate(contract.performanceDetails.eventDate)} />
              <Row label="Hora" value={contract.performanceDetails.showTime} />
              <Row label="Duración" value={contract.performanceDetails.durationMinutes ? `${contract.performanceDetails.durationMinutes} min` : null} />
            </div>
          </div>
        )}

        {/* Fee */}
        {(contract.feeAmount != null || contract.paymentTerms.length > 0) && (
          <div className="rounded-3xl border border-gray-200 bg-white p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Honorarios</h2>
            {contract.feeAmount != null && (
              <p className="text-3xl font-black text-black">
                {formatCurrency(contract.feeAmount, contract.feeCurrency)}
              </p>
            )}
            {contract.paymentTerms.length > 0 && (
              <div className="space-y-2">
                {contract.paymentTerms.map((term, i) => (
                  <div key={i} className="flex items-center justify-between rounded-xl border border-gray-100 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold">{term.description || `Pago ${i + 1}`}</p>
                      <p className="text-xs text-gray-500">{term.percentage}% · {term.method}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${term.paid ? "bg-green-100 text-green-700" : "border border-gray-200 text-gray-500"}`}>
                      {term.paid ? "Pagado" : "Pendiente"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Clauses */}
        {contract.clauses.length > 0 && (
          <div className="rounded-3xl border border-gray-200 bg-white p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">
              Cláusulas ({contract.clauses.length})
            </h2>
            <div className="space-y-4">
              {contract.clauses.map((clause) => (
                <div key={clause.order} className="border-l-2 border-gray-200 pl-4 space-y-1">
                  <p className="text-sm font-bold text-black">
                    {clause.order}. {clause.title || `Cláusula ${clause.order}`}
                  </p>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">
                    {clause.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
        {contract.look.footer && <p className="text-center text-xs text-gray-500">{contract.look.footer}</p>}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white px-6 py-4 mt-10">
        <div className="mx-auto max-w-3xl flex items-center justify-center">
          <p className="text-xs text-gray-400">
            Documento generado por{" "}
            <span className="font-black text-black">GresK</span>
            {" "}· Plataforma de gestión para promotoras musicales
          </p>
        </div>
      </footer>
    </div>
  )
}
