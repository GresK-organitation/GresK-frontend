"use client"

import { useState } from "react"
import { getCrew } from "@/lib/api/logistics"
import type { CrewMemberResponse } from "@/lib/api/types/logistics"
import { useLoad } from "@/hooks/use-load"
import { DOCUMENT_LABELS } from "@/lib/promoter/documents"
import { formatDay, toMadridTime } from "@/lib/promoter/tours"
import {
  EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, EditorialPageTitle, EmptyBlock, PromoterPage, SkeletonBlock, editorialStatusBadge,
} from "@/components/ui/editorial"
import { SectionTabs, TOUR_TABS } from "@/components/promoter/section-tabs"
import { CrewForm } from "@/components/promoter/tours/crew-form"

export default function CrewPage() {
  const { data: crew, error, reload } = useLoad("equipo", getCrew)
  const [open, setOpen] = useState<"new" | CrewMemberResponse | null>(null)
  const [showInactive, setShowInactive] = useState(false)
  const inactive = crew?.filter((p) => !p.active).length ?? 0
  const shown = crew?.filter((p) => showInactive || p.active) ?? []

  return (
    <PromoterPage>
      <SectionTabs tabs={TOUR_TABS} />
      <EditorialPageTitle
        eyebrow="Panel de promotora"
        title="Equipo"
        description="Tour managers, técnicos y conductores que trabajan contigo, con sus documentos para viajar."
        action={<button type="button" onClick={() => setOpen("new")} className={EDITORIAL_BTN_INVERSE}>+ Nueva persona</button>}
      />

      {!crew && !error && <SkeletonBlock className="h-40" />}
      {error && <EmptyBlock title={error.message} />}
      {crew && !error && shown.length === 0 && <EmptyBlock title="Tu equipo está vacío" description="Añade a quien viaja contigo y podrás sumarlo a cualquier gira. Los músicos están en la ficha de cada artista." />}
      {shown.length > 0 && (
        <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
          {shown.map((person) => (
            <li key={person.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="text-base font-bold text-black">{person.name}</p>
                <p className="text-black/70">{[person.defaultRole, person.contactPhone, person.contactEmail].filter(Boolean).join(" · ")}</p>
                {person.documents.map((d) => <Expiry key={d.type} label={DOCUMENT_LABELS[d.type]} date={d.expiryDate} />)}
              </div>
              <div className="flex items-center gap-2">
                {!person.active && <span className={editorialStatusBadge("neutral")}>De baja</span>}
                <button type="button" onClick={() => setOpen(person)} aria-label={`Abrir a ${person.name}`} className={EDITORIAL_BTN}>Abrir</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {inactive > 0 && (
        <button type="button" onClick={() => setShowInactive((v) => !v)} className="mt-4 text-sm font-semibold underline underline-offset-4">
          {showInactive ? "Ocultar a quien está de baja" : `Ver a quien está de baja (${inactive})`}
        </button>
      )}

      {open && <CrewForm person={open === "new" ? null : open} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); reload() }} />}
    </PromoterPage>
  )
}

function Expiry({ label, date }: { label: string; date: string | null }) {
  const [today] = useState(() => toMadridTime(Date.now()).slice(0, 10))
  if (!date) return <p className="text-black/70">{label}, no caduca</p>
  const expired = date < today
  return <p className={expired ? "font-semibold text-[#c42e00]" : "text-black/70"}>{label}, {expired ? "caducó el" : "caduca el"} {formatDay(date)}</p>
}
