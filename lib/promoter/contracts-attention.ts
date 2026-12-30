import { type AttentionItem } from "@/components/promoter/list-toolbar"
import { contractStage } from "@/lib/promoter/contract-status-styles"
import { getContractInstallments } from "@/lib/api/finance"
import type { ContractSummaryResponse } from "@/lib/api/types/contract"

const DAY_MS = 86_400_000
/** Días esperando firma a partir de los cuales se avisa. */
const WAITING_DAYS = 7
/** Antelación con la que se avisa de una actuación sin contrato firmado. */
const UPCOMING_DAYS = 30

/** Vencimientos pasados y sin pagar de los contratos firmados. */
export interface OverduePayment { contractId: string; count: number; oldest: string }

export function formatDate(iso: string) {
  return new Date(iso.length === 10 ? `${iso}T00:00:00` : iso)
    .toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
}

/** Firmados con algún pago pendiente cuya fecha ya ha pasado. */
export async function loadOverdue(list: ContractSummaryResponse[]): Promise<OverduePayment[]> {
  const today = new Date().toLocaleDateString("en-CA") // AAAA-MM-DD en hora local
  const found = await Promise.all(
    list
      .filter((c) => c.status === "SIGNED")
      .map(async (c) => {
        const rows = await getContractInstallments(c.id).catch(() => [])
        const late = rows.filter((i) => i.status === "PENDING" && i.dueDate < today).map((i) => i.dueDate).sort()
        return late.length ? { contractId: c.id, count: late.length, oldest: late[0] } : null
      }),
  )
  return found.filter((x): x is OverduePayment => x !== null)
}

/** Lo que pide atención, por este orden: pagos vencidos, actuaciones próximas sin firmar y firmas que tardan. */
export function contractsAttention(
  contracts: ContractSummaryResponse[],
  overdue: OverduePayment[],
  titleOf: (contract: ContractSummaryResponse) => string,
): AttentionItem[] {
  const today = new Date(new Date().toDateString()).getTime()
  const upcoming: AttentionItem[] = []
  const waiting: AttentionItem[] = []
  for (const c of contracts) {
    const stage = contractStage(c.status)
    if (stage !== "draft" && stage !== "pending") continue
    const href = `/promoter/contracts/${c.id}`
    const daysToShow = c.perfEventDate
      ? Math.round((new Date(`${c.perfEventDate}T00:00:00`).getTime() - today) / DAY_MS)
      : null
    if (daysToShow !== null && daysToShow >= 0 && daysToShow <= UPCOMING_DAYS) {
      upcoming.push({
        id: `show-${c.id}`,
        title: titleOf(c),
        detail: `${daysToShow === 0 ? "Actúa hoy" : `Actúa en ${daysToShow} día${daysToShow === 1 ? "" : "s"}`} y el contrato no está firmado`,
        href,
        cta: "Revisar",
      })
      continue
    }
    const waited = Math.floor((Date.now() - new Date(c.updatedAt).getTime()) / DAY_MS)
    if (stage === "pending" && waited >= WAITING_DAYS) {
      waiting.push({ id: `wait-${c.id}`, title: titleOf(c), detail: `Esperando firma desde hace ${waited} días`, href, cta: "Revisar" })
    }
  }
  const late: AttentionItem[] = overdue.flatMap((p) => {
    const c = contracts.find((x) => x.id === p.contractId)
    return c
      ? [{
          id: `pay-${p.contractId}`,
          title: titleOf(c),
          detail: `${p.count} pago${p.count > 1 ? "s" : ""} vencido${p.count > 1 ? "s" : ""} desde el ${formatDate(p.oldest)}`,
          href: `/promoter/contracts/${p.contractId}?tab=payments`,
          cta: "Ver pagos",
        }]
      : []
  })
  return [...late, ...upcoming, ...waiting]
}
