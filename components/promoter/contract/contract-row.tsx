import Link from "next/link"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD } from "@/components/ui/editorial"
import { ShowChip } from "@/components/promoter/show-chip"
import { RowMenu, type RowAction } from "@/components/promoter/list-toolbar"
import type { useShowNames } from "@/hooks/use-show-names"
import { CONTRACT_STATUS_LABEL, CONTRACT_STATUS_STYLE, contractStage } from "@/lib/promoter/contract-status-styles"
import type { ContractSummaryResponse } from "@/lib/api/types/contract"
import { TYPE_LABEL } from "./form"

function formatCurrency(amount: number, currency: string | null) {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: currency ?? "EUR", maximumFractionDigits: 0 }).format(amount)
}

export function ContractRow({ contract: c, title, showNames, actions, busy, onSign }: {
  contract: ContractSummaryResponse
  title: string
  showNames: ReturnType<typeof useShowNames>
  actions: RowAction[]
  busy: boolean
  onSign: () => void
}) {
  const stage = contractStage(c.status)
  return (
    <li className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${EDITORIAL_CARD}`}>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className={CONTRACT_STATUS_STYLE[c.status]}>{CONTRACT_STATUS_LABEL[c.status]}</span>
          <ShowChip showId={c.linkedShowId} linkStatus={c.linkStatus} names={showNames} />
        </div>
        <Link href={`/promoter/contracts/${c.id}`} className="block text-base font-black text-black hover:underline">
          {title}
        </Link>
        <p className="mt-0.5 text-xs text-black/65">
          {[c.referenceNumber, TYPE_LABEL[c.type], c.feeAmount != null && formatCurrency(c.feeAmount, c.feeCurrency)]
            .filter(Boolean).join(" · ")}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {stage === "draft" && (
          <Link href={`/promoter/contracts/${c.id}`} className={EDITORIAL_BTN_INVERSE}>Revisar</Link>
        )}
        {stage === "pending" && (
          <button onClick={onSign} disabled={busy} className={EDITORIAL_BTN_INVERSE}>
            Registrar firma
          </button>
        )}
        {stage === "signed" && (
          <Link href={`/promoter/contracts/${c.id}?tab=payments`} className={EDITORIAL_BTN}>Ver pagos</Link>
        )}
        {stage === "closed" && (
          <Link href={`/promoter/contracts/${c.id}`} className={EDITORIAL_BTN}>Ver</Link>
        )}
        <RowMenu label={title} actions={actions} busy={busy} />
      </div>
    </li>
  )
}
