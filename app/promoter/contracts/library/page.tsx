"use client"

import Link from "next/link"
import { HelpTip } from "@/components/ui/help-tip"
import type { GlossaryTerm } from "@/lib/glossary"
import {
  EDITORIAL_BTN,
  EDITORIAL_CARD,
  EditorialBackLink,
  EditorialPageTitle,
  PromoterPage,
} from "@/components/ui/editorial"

const SECTIONS: { title: string; term: GlossaryTerm; text: string; href: string; cta: string }[] = [
  {
    title: "Cláusulas",
    term: "clausula",
    text: "Párrafos que repites en tus contratos. Las insertas al crear o editar un borrador y allí puedes retocarlas.",
    href: "/promoter/contracts/clause-templates",
    cta: "Ver cláusulas",
  },
  {
    title: "Plantillas",
    term: "plantilla",
    text: "El punto de partida de un contrato: cláusulas en orden, plan de pagos y aspecto.",
    href: "/promoter/contracts/templates",
    cta: "Ver plantillas",
  },
]

export default function ContractLibraryPage() {
  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/contracts" label="CONTRATOS" />
      <EditorialPageTitle
        eyebrow="Contratos"
        title="Biblioteca"
        description="El material que reutilizas al preparar contratos."
      />
      <p className="mb-4 text-sm text-black">
        <Link href="/promoter/contracts/company" className="font-semibold underline underline-offset-4">Mi empresa y marca</Link>
        {" "}· tus datos, logo y colores.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <section key={s.href} className={`flex flex-col items-start gap-3 p-6 ${EDITORIAL_CARD}`}>
            <h2 className="flex items-center gap-2 text-lg font-black text-black">
              {s.title}
              <HelpTip term={s.term} />
            </h2>
            <p className="flex-1 text-sm text-black/70">{s.text}</p>
            <Link href={s.href} className={EDITORIAL_BTN}>{s.cta}</Link>
          </section>
        ))}
      </div>
    </PromoterPage>
  )
}
