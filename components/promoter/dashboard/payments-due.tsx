import Link from "next/link"
import type { DashboardInstallment } from "@/lib/dashboard/use-dashboard-data"
import { EDITORIAL_CARD, EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"

const DAY_MS = 86_400_000
const WINDOW_DAYS = 14

function money(n: number, currency: string) {
  return `${n.toLocaleString("es-ES", { maximumFractionDigits: 2 })} ${currency === "EUR" ? "€" : currency}`
}

/** Pagos a artistas vencidos o con vencimiento en los próximos 14 días. */
export function PaymentsDue({ installments, todayStr }: { installments: DashboardInstallment[] | null; todayStr: string }) {
  if (!installments) return <SkeletonBlock className="h-32" />

  const today = new Date(`${todayStr}T00:00:00`).getTime()
  const rows = installments
    .filter((i) => i.status === "PENDING" && new Date(`${i.dueDate}T00:00:00`).getTime() - today <= WINDOW_DAYS * DAY_MS)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))

  if (rows.length === 0) {
    return <EmptyBlock title="Sin pagos pendientes" description={`No hay pagos vencidos ni que venzan en los próximos ${WINDOW_DAYS} días.`} />
  }

  const total = rows.reduce((n, i) => n + i.amount, 0)
  const late = rows.filter((i) => i.dueDate < todayStr)
  const upcoming = rows.filter((i) => i.dueDate >= todayStr)
  const overdue = late.length

  return (
    <div className={EDITORIAL_CARD}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-black px-5 py-3">
        <p className="font-sans text-xl font-black text-black">{money(total, rows[0].currency)}</p>
        <p className={`font-mono text-[11px] font-bold uppercase tracking-widest ${overdue > 0 ? "text-[#FF3B00]" : "text-black/65"}`}>
          {rows.length} pago{rows.length > 1 ? "s" : ""} a artistas{overdue > 0 ? ` · ${overdue} vencido${overdue > 1 ? "s" : ""}` : ""}
        </p>
      </div>
      {late.length > 0 && <PaymentGroup title="Vencidos" rows={late} today={today} />}
      {upcoming.length > 0 && <PaymentGroup title={`Próximos ${WINDOW_DAYS} días`} rows={upcoming} today={today} />}
    </div>
  )
}

function PaymentGroup({ title, rows, today }: { title: string; rows: DashboardInstallment[]; today: number }) {
  return (
    <div>
      <p className="border-b border-black/15 bg-[#F4F1EA] px-5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-black/65">
        {"// "}{title} · {rows.length}
      </p>
      <ul className="divide-y divide-black/15">
        {rows.slice(0, 6).map((i) => {
          const days = Math.round((new Date(`${i.dueDate}T00:00:00`).getTime() - today) / DAY_MS)
          const late = days < 0
          return (
            <li key={i.id}>
              <Link
                href={`/promoter/contracts/${i.contractId}`}
                className={`flex items-center gap-4 border-l-4 px-5 py-3 transition-colors hover:bg-[#F4F1EA] ${late ? "border-[#FF3B00]" : "border-transparent"}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-black">{i.partyBName ?? i.referenceNumber}</p>
                  <p className="truncate font-mono text-[11px] uppercase tracking-widest text-black/65">
                    {i.referenceNumber} · {i.purpose === "DEPOSIT" ? "Anticipo" : i.purpose === "BALANCE" ? "Saldo" : "Pago"}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-sm font-bold text-black">{money(i.amount, i.currency)}</p>
                  <p className={`font-mono text-[11px] font-bold uppercase tracking-widest ${late ? "text-[#FF3B00]" : "text-black/65"}`}>
                    {late ? `Vencido hace ${-days} d` : days === 0 ? "Hoy" : days === 1 ? "Mañana" : `En ${days} días`}
                  </p>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
