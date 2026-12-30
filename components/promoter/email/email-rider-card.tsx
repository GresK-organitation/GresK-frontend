"use client"

import { useState } from "react"
import { Loader2, ChevronDown, ChevronUp, Package, GitBranch } from "lucide-react"
import { EDITORIAL_BTN_INVERSE, EDITORIAL_CARD } from "@/components/ui/editorial"
import { confirmRiderVersion } from "@/lib/api/email"
import type { RiderVersionResponse } from "@/lib/api/types/email"
import { errorMessage, toast } from "@/lib/toast"

/** Rider que la IA ha sacado del email. La primera versión es la más reciente, aunque siga sin confirmar. */
export function EmailRiderCard({ versions, onChange }: {
  versions: RiderVersionResponse[]
  onChange: (versions: RiderVersionResponse[]) => void
}) {
  const [confirming, setConfirming] = useState(false)
  const [showVersions, setShowVersions] = useState(false)
  const rider = versions[0]

  async function handleConfirm() {
    setConfirming(true)
    try {
      const confirmed = await confirmRiderVersion(rider.eventId, rider.id)
      onChange(versions.map((v) => (v.id === confirmed.id ? confirmed : v)))
      toast.success("Rider confirmado")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo confirmar el rider."))
    } finally {
      setConfirming(false)
    }
  }

  return (
    <div className={`p-5 ${EDITORIAL_CARD}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-black/60" />
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            Rider v{rider.versionNumber}
          </p>
        </div>
        <span className={`px-2 py-0.5 text-[11px] font-bold ${
          rider.createdBy === "AI"
            ? "bg-black text-white"
            : "border border-black/30 text-black/60"
        }`}>
          {rider.createdBy === "AI" ? "IA" : "Manual"}
        </span>
      </div>
      <dl className="space-y-2">
        {Object.entries(rider.riderData).map(([key, value]) => (
          <div key={key}>
            <dt className="text-[11px] font-bold uppercase tracking-wide text-black/65">
              {key.replace(/_/g, " ")}
            </dt>
            <dd className="text-xs font-medium text-black mt-0.5">{String(value)}</dd>
          </div>
        ))}
      </dl>
      {rider.notes && (
        <p className="mt-3 text-xs font-medium text-black/65 border-t border-black/15 pt-3">
          {rider.notes}
        </p>
      )}

      {!rider.confirmedAt && (
        <div className="mt-3 border-t border-black/15 pt-3">
          <p className="text-xs font-bold text-[#c42e00]">
            Lo ha sacado la IA de un email. No es el rider del evento hasta que lo confirmes.
          </p>
          <button onClick={handleConfirm} disabled={confirming} className={`${EDITORIAL_BTN_INVERSE} mt-3`}>
            {confirming && <Loader2 className="h-3 w-3 animate-spin" />}
            Confirmar rider
          </button>
        </div>
      )}

      {/* Version history */}
      {versions.length > 1 && (
        <button
          onClick={() => setShowVersions((v) => !v)}
          className="mt-4 w-full flex items-center justify-between text-xs font-bold text-black/65 hover:text-black transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <GitBranch className="h-3.5 w-3.5" />
            {versions.length} versiones
          </span>
          {showVersions ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      )}
      {showVersions && (
        <div className="mt-2 space-y-1">
          {versions.map((v) => (
            <div
              key={v.id}
              className="flex items-center justify-between bg-[#F4F1EA] px-3 py-2"
            >
              <span className="text-xs font-bold text-black/70">v{v.versionNumber}</span>
              <span className="text-[11px] font-bold text-black/65">
                {v.createdBy === "AI" ? "IA" : "Manual"}{!v.confirmedAt && " · sin confirmar"} · {new Date(v.createdAt).toLocaleDateString("es-ES")}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
