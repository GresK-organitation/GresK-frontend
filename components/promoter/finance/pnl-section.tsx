import type { EventPnlResponse, CostSubcategory } from "@/lib/api/types/finance"
import { EDITORIAL_CARD, SectionHeading } from "@/components/ui/editorial"
import { LABEL, SUBCATEGORY_LABEL, formatMoney } from "./event-finance-shared"

/** De dónde salen los ingresos. */
export function incomeDetail(pnl: EventPnlResponse): string {
  if (pnl.closed) return "Los del cierre de la producción"
  const boxOffice = `Entradas ${formatMoney(pnl.netRevenue, pnl.currency)} (${formatMoney(pnl.grossRevenue, pnl.currency)} con IVA)`
  return pnl.invoicedIncome === 0 ? boxOffice : `${boxOffice} y facturas emitidas ${formatMoney(pnl.invoicedIncome, pnl.currency)}`
}

export function PnlSection({ pnl }: { pnl: EventPnlResponse }) {
  const costBreakdownEntries = (Object.entries(pnl.costBreakdown) as [CostSubcategory, number][]).sort((a, b) => b[1] - a[1])
  const maxBreakdown = costBreakdownEntries.length > 0 ? costBreakdownEntries[0][1] : 0

  return (
    <section>
      <SectionHeading index="01" title="P&L" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`p-5 ${EDITORIAL_CARD}`}>
          <p className={LABEL}>Ingresos, sin IVA</p>
          <p className="mt-2 font-sans text-2xl font-black text-black">{formatMoney(pnl.totalIncome, pnl.currency)}</p>
          <p className="mt-1 text-xs text-black/65">{incomeDetail(pnl)}</p>
        </div>
        <div className={`p-5 ${EDITORIAL_CARD}`}>
          <p className={LABEL}>Costes fijos</p>
          <p className="mt-2 font-sans text-2xl font-black text-black">{formatMoney(pnl.totalFixedCosts, pnl.currency)}</p>
        </div>
        <div className={`p-5 ${EDITORIAL_CARD}`}>
          <p className={LABEL}>Costes variables</p>
          <p className="mt-2 font-sans text-2xl font-black text-black">{formatMoney(pnl.totalVariableCosts, pnl.currency)}</p>
        </div>
        <div className={`border p-5 ${pnl.netProfit < 0 ? "border-[#FF3B00] bg-white" : "border-black bg-black text-white"}`}>
          <p className={`font-mono text-[11px] font-bold uppercase tracking-widest ${pnl.netProfit < 0 ? "text-[#c42e00]" : "text-white/60"}`}>
            Beneficio neto
          </p>
          <p className={`mt-2 font-sans text-2xl font-black ${pnl.netProfit < 0 ? "text-[#FF3B00]" : ""}`}>
            {formatMoney(pnl.netProfit, pnl.currency)}
          </p>
        </div>
      </div>

      {costBreakdownEntries.length > 0 && (
        <div className={`mt-4 p-5 ${EDITORIAL_CARD}`}>
          <p className={`mb-3 ${LABEL}`}>Desglose de costes</p>
          <div className="space-y-2.5">
            {costBreakdownEntries.map(([sub, amount]) => (
              <div key={sub}>
                <div className="mb-1 flex items-center justify-between font-mono text-[11px] uppercase tracking-widest">
                  <span className="text-black/70">{SUBCATEGORY_LABEL[sub] ?? sub}</span>
                  <span className="font-bold text-black">{formatMoney(amount, pnl.currency)}</span>
                </div>
                <div className="relative h-2 w-full overflow-hidden border border-black bg-white">
                  <div
                    className="absolute inset-y-0 left-0 bg-black transition-all"
                    style={{ width: `${maxBreakdown > 0 ? (amount / maxBreakdown) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
