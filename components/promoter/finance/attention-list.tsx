"use client"

import { useState } from "react"
import Link from "next/link"
import { AlertTriangle } from "lucide-react"
import { type FinanceOverview } from "@/lib/promoter/finance-overview"

const ATTENTION_VISIBLE = 5

/** Facturas, desviaciones y liquidaciones que esperan a la promotora. */
export function AttentionList({ items }: { items: FinanceOverview["attention"] }) {
  const [showAll, setShowAll] = useState(false)
  if (items.length === 0) {
    return (
      <p className="mb-10 border border-black bg-white px-5 py-3 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
        {"// Todo al día · sin facturas, desviaciones ni liquidaciones pendientes"}
      </p>
    )
  }

  return (
    <section className="mb-10 border-2 border-[#FF3B00] bg-white">
      <div className="flex items-center gap-2 border-b border-[#FF3B00] px-5 py-3 text-[#c42e00]">
        <AlertTriangle className="h-4 w-4" />
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest">
          Requiere tu atención · {items.length}
        </span>
      </div>
      <ul className="divide-y divide-black/10">
        {(showAll ? items : items.slice(0, ATTENTION_VISIBLE)).map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 transition-colors hover:bg-black hover:text-white"
            >
              <span className="min-w-0">
                <span className="block truncate font-sans text-sm font-black uppercase tracking-tight">{item.title}</span>
                <span className="block font-mono text-[11px] uppercase tracking-widest opacity-75">{item.detail}</span>
              </span>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest">RESOLVER →</span>
            </Link>
          </li>
        ))}
      </ul>
      {items.length > ATTENTION_VISIBLE && (
        <button
          onClick={() => setShowAll((v) => !v)}
          className="w-full border-t border-black/10 px-5 py-2 text-left font-mono text-[11px] font-bold uppercase tracking-widest transition-colors hover:text-[#c42e00]"
        >
          {showAll ? "Ver menos" : `Ver ${items.length - ATTENTION_VISIBLE} Más`}
        </button>
      )}
    </section>
  )
}
