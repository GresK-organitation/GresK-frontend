"use client"

import { useState } from "react"
import Link from "next/link"
import { Mail } from "lucide-react"
import type { EmailClassification, EmailResponse } from "@/lib/api/types/email"
import { EDITORIAL_CARD, SkeletonBlock, editorialTabClass } from "@/components/ui/editorial"

const LABEL: Record<EmailClassification, string> = {
  RIDER: "Rider",
  CACHE: "Caché",
  HORARIO: "Horario",
  CONTRATO: "Contrato",
  LOGISTICA: "Logística",
  CONFIRMACION: "Confirmación",
  CAMBIO: "Cambio",
  LIQUIDACION: "Liquidación",
  FACTURA: "Factura",
  CONTINUATION: "Hilo",
  OTRO: "Otro",
}

type Filter = "ALL" | "ERROR" | "UNLINKED" | EmailClassification

const isError = (e: EmailResponse) => e.processingStatus === "FAILED" || e.processingStatus === "DEAD_LETTER"

/** Bandeja resumida: filtros por categoría y los correos urgentes (error o cambio) primero. */
export function InboxBlock({ emails }: { emails: EmailResponse[] | null }) {
  const [filter, setFilter] = useState<Filter>("ALL")

  const list = emails ?? []
  const counts = new Map<EmailClassification, number>()
  for (const e of list) if (e.classification) counts.set(e.classification, (counts.get(e.classification) ?? 0) + 1)
  const errors = list.filter(isError).length
  const unlinked = list.filter((e) => !e.eventId && e.classification && e.classification !== "OTRO").length

  const chips: { key: Filter; label: string; n: number }[] = [
    { key: "ALL", label: "Todos", n: list.length },
    ...(errors > 0 ? [{ key: "ERROR" as Filter, label: "Error", n: errors }] : []),
    ...(unlinked > 0 ? [{ key: "UNLINKED" as Filter, label: "Sin vincular", n: unlinked }] : []),
    ...[...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c, n]) => ({ key: c as Filter, label: LABEL[c], n })),
  ]

  const urgent = (e: EmailResponse) => isError(e) || e.classification === "CAMBIO"
  const shown = list
    .filter((e) =>
      filter === "ALL" ? true
      : filter === "ERROR" ? isError(e)
      : filter === "UNLINKED" ? !e.eventId && e.classification && e.classification !== "OTRO"
      : e.classification === filter,
    )
    .sort((a, b) => Number(urgent(b)) - Number(urgent(a)) || +new Date(b.receivedAt) - +new Date(a.receivedAt))
    .slice(0, 5)

  return (
    <div className={`p-6 ${EDITORIAL_CARD}`}>
      <div className="mb-4 flex items-center justify-between border-b border-black pb-3">
        <h3 className="font-sans text-xl font-black uppercase tracking-tight text-black">Bandeja</h3>
        <Link href="/promoter/emails" className="font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#c42e00]">
          Ver todo
        </Link>
      </div>

      {emails === null ? (
        <SkeletonBlock className="h-20" />
      ) : list.length === 0 ? (
        <p className="font-mono text-xs uppercase tracking-widest text-black/65">Sin emails nuevos.</p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <button key={c.key} onClick={() => setFilter(c.key)} className={`${editorialTabClass(filter === c.key)} !px-2.5 !py-1 !text-[11px]`}>
                {c.label} · {c.n}
              </button>
            ))}
          </div>
          <div className="space-y-0.5">
            {shown.length === 0 ? (
              <p className="font-mono text-xs uppercase tracking-widest text-black/65">Nada en esta categoría.</p>
            ) : (
              shown.map((email) => (
                <Link
                  key={email.id}
                  href={`/promoter/emails/${email.id}`}
                  className={`flex items-start gap-3 border-l-2 px-3 py-2.5 transition-colors hover:bg-[#F4F1EA] ${
                    urgent(email) ? "border-[#FF3B00]" : "border-transparent"
                  }`}
                >
                  <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-black/60" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-black">{email.subject}</p>
                    <p className="truncate font-mono text-[11px] uppercase tracking-widest text-black/65">
                      {email.fromAddress}
                      {email.classification && ` · ${LABEL[email.classification]}`}
                    </p>
                  </div>
                  {email.classification === "CAMBIO" && (
                    <span className="shrink-0 border border-[#FF3B00] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest text-[#c42e00]">
                      Cambio
                    </span>
                  )}
                </Link>
              ))
            )}
          </div>
        </>
      )}
    </div>
  )
}
