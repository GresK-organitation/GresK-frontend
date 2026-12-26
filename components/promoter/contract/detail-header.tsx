import { HelpTip } from "@/components/ui/help-tip"
import { TYPE_LABEL } from "@/components/promoter/contract/form"
import type { ContractResponse } from "@/lib/api/types/contract"
import { CONTRACT_STATUS_LABEL, CONTRACT_STATUS_STYLE, contractStage } from "@/lib/promoter/contract-status-styles"
import type { ReactNode } from "react"
import type { SaveState } from "@/hooks/use-autosave"

const PROGRESS = ["Borrador", "Pendiente de firma", "Firmado"]

/** Estado, título y progreso del contrato. Los botones de acción llegan como hijos. */
export function ContractHeader({ contract, title, saveState, children }: {
  contract: ContractResponse
  title: string
  /** Solo en borrador: lo demás no se edita. */
  saveState: SaveState | null
  children: ReactNode
}) {
  const stage = contractStage(contract.status)
  const step = stage === "signed" || contract.status === "ARCHIVED" ? 2 : stage === "pending" ? 1 : 0

  return (
    <header className="mb-6 border-b-2 border-black pb-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className={CONTRACT_STATUS_STYLE[contract.status]}>{CONTRACT_STATUS_LABEL[contract.status]}</span>
        <HelpTip term="firma" />
        {saveState && (
          <span role="status" className={`text-xs ${saveState === "error" ? "font-bold text-[#c42e00]" : "text-black/65"}`}>
            {saveState === "saved" ? "Todo guardado" : saveState === "pending" ? "Guardando…" : "Sin guardar"}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 basis-full sm:basis-0 sm:grow">
          <p className="text-2xl font-black text-black sm:text-3xl">{title}</p>
          <p className="mt-1 text-sm text-black/70">
            {contract.referenceNumber} · {TYPE_LABEL[contract.type]}
            {contract.hasSignedPdf && " · PDF firmado subido"}
          </p>
        </div>
        {children}
      </div>

      {stage !== "closed" && (
        <ol aria-label="Progreso" className="mt-4 grid grid-cols-3 gap-1">
          {PROGRESS.map((label, i) => (
            <li key={label} aria-current={i === step ? "step" : undefined}
              className={`border-t-4 pt-1 text-xs ${i <= step ? "border-black font-bold text-black" : "border-black/20 text-black/55"}`}>
              {label}
            </li>
          ))}
        </ol>
      )}
    </header>
  )
}
